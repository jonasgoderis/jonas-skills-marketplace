#!/usr/bin/env bash
# Compares a project brain's document index with the files on disk.
#
#   index-diff.sh [--base DIR] INDEX_FILE [SOURCE_FOLDER ...]
#
# INDEX_FILE is the brain's 00_DOCUMENT_INDEX.md. Its table must have a column
# whose header starts with "Document", "File" or "Path", and a column whose
# header starts with "Size". An "ID" column is optional and is used in the report.
#
# Paths in the index are relative to the base folder. The base is the folder
# that holds the index, unless --base says otherwise. Use --base when the
# sources sit next to the brain rather than inside it, for example
# --base .. with index rows like `Input/offer.docx`.
#
# SOURCE_FOLDER arguments are relative to the base too. With none, the whole
# base folder is scanned.
#
# The size column is how a new version is detected: a file whose size differs
# from its index row is reported as CHANGED. The script only reports. It never
# writes, moves or deletes anything, and it always exits 0 unless the arguments
# are wrong, so a refresh can read its output and carry on.
#
# Works with bash 3.2 (the macOS default) and with GNU tools. Needs find, awk, wc.
set -u

usage() { sed -n '2,22p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }

base=""
while [ $# -gt 0 ]; do
  case "$1" in
    --base) [ $# -ge 2 ] || usage; base="$2"; shift 2 ;;
    -h|--help) usage ;;
    --) shift; break ;;
    -*) echo "Unknown option: $1" >&2; usage ;;
    *) break ;;
  esac
done
[ $# -ge 1 ] || usage
index="$1"; shift
[ -f "$index" ] || { echo "Index file not found: $index" >&2; exit 2; }

index_dir="$(cd "$(dirname "$index")" && pwd)"
[ -n "$base" ] || base="$index_dir"
[ -d "$base" ] || { echo "Base folder not found: $base" >&2; exit 2; }
base="$(cd "$base" && pwd)"

# The brain's own folder, relative to the base ("" when the brain is the base).
case "$index_dir/" in
  "$base/"*) brain_rel="${index_dir#$base}"; brain_rel="${brain_rel#/}" ;;
  *) brain_rel="" ;;
esac

tmp="${TMPDIR:-/tmp}/index-diff.$$"
mkdir -p "$tmp" || exit 2
trap 'rm -rf "$tmp"' EXIT

# 1. Index rows -> path<TAB>size<TAB>id
awk -F'|' -v hfile="$tmp/header" '
  function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
  function cellpath(s,   a) {
    s = trim(s)
    if (match(s, /`[^`]+`/)) return substr(s, RSTART + 1, RLENGTH - 2)
    if (match(s, /\[[^]]+\]/)) return substr(s, RSTART + 1, RLENGTH - 2)
    return s
  }
  /^[ \t]*\|/ {
    if (!hdr) {
      for (i = 2; i < NF; i++) {
        h = tolower(trim($i))
        if (h ~ /^(document|file|path)/ && !pc) pc = i
        else if (h ~ /^size/ && !sc) sc = i
        else if (h == "id" && !ic) ic = i
      }
      if (pc && sc) { hdr = 1; found = 1 }
      next
    }
    if ($0 ~ /^[ \t]*\|[ \t:|-]+\|[ \t]*$/) next      # separator row
    p = cellpath($pc); s = trim($sc); gsub(/[^0-9]/, "", s)
    id = ic ? trim($ic) : ""
    if (p != "") printf "%s\t%s\t%s\n", p, s, id
    next
  }
  hdr && !/^[ \t]*\|/ { hdr = 0; pc = sc = ic = 0 }   # a later table starts fresh
  END { if (found) print "" > hfile }
' "$index" > "$tmp/index.tsv"

rows=$(wc -l < "$tmp/index.tsv" | tr -d ' ')
if [ ! -f "$tmp/header" ]; then
  echo "No index table found in $index."
  echo "The table needs a 'Document' (or 'File'/'Path') column and a 'Size' column."
fi

# 2. Files on disk -> path<TAB>size, relative to the base
[ $# -gt 0 ] || set -- "."
for src in "$@"; do
  if [ ! -d "$base/$src" ]; then
    echo "Note: source folder not found, skipped: $src" >&2
    continue
  fi
  (cd "$base" && find "$src" \( -name .git -o -name .obsidian -o -name .claude \) -prune -o -type f -print) |
  while IFS= read -r f; do
    f="${f#./}"
    name="${f##*/}"
    case "$name" in
      .DS_Store|Thumbs.db|desktop.ini|'~$'*|'.~lock.'*|*.tmp) continue ;;
    esac
    if [ -n "$brain_rel" ]; then
      # The brain sits inside a source folder: skip all of its files.
      case "$f" in "$brain_rel"/*) continue ;; esac
    else
      # The brain is the base: skip its own notes, keep everything else.
      case "$f" in
        CLAUDE.md|00_*.md|decisions.md|open-questions.md|notes/*) continue ;;
      esac
    fi
    size=$(wc -c < "$base/$f" | tr -d ' ')
    printf '%s\t%s\n' "$f" "$size"
  done
done | sort -u > "$tmp/disk.tsv"

# 3. Compare and report
awk -F'\t' -v rows="$rows" -v index_file="$index" -v base="$base" '
  FILENAME == ARGV[1] { isz[$1] = $2; iid[$1] = $3; order[++n] = $1
              if ($3 ~ /^[A-Za-z]+-[0-9]+$/) {
                split($3, a, "-"); g = a[1]; v = a[2] + 0
                if (!(g in top) || v > top[g]) top[g] = v
              }
              next }
  { dsz[$1] = $2; dorder[++m] = $1 }
  END {
    for (i = 1; i <= m; i++) {
      p = dorder[i]
      if (!(p in isz)) new[++nn] = p
      else if (isz[p] != dsz[p]) chg[++nc] = p
      else same++
    }
    for (i = 1; i <= n; i++) if (!(order[i] in dsz)) mis[++nm] = order[i]

    printf "Index: %s (%d rows)\nBase:  %s\n\n", index_file, rows, base
    printf "NEW (%d)\n", nn
    for (i = 1; i <= nn; i++) printf "  %s  [%s bytes]\n", new[i], dsz[new[i]]
    printf "CHANGED (%d)\n", nc
    for (i = 1; i <= nc; i++) { p = chg[i]
      printf "  %s  %s  [index %s bytes, now %s bytes]\n", (iid[p] != "" ? iid[p] : "-"), p, (isz[p] != "" ? isz[p] : "?"), dsz[p] }
    printf "MISSING (%d)\n", nm
    for (i = 1; i <= nm; i++) printf "  %s  %s\n", (iid[mis[i]] != "" ? iid[mis[i]] : "-"), mis[i]
    printf "UNCHANGED (%d)\n", same + 0
    ng = 0; for (g in top) ng++
    if (ng) { printf "\nHighest ID per group (the next new file gets the next number):\n"
              for (g in top) printf "  %s-%02d\n", g, top[g] }
  }
' "$tmp/index.tsv" "$tmp/disk.tsv"
exit 0
