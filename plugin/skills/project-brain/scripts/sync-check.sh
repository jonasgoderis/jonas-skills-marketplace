#!/usr/bin/env bash
# Checks the copies listed in a project brain's 00_PUBLISHED.md against their masters.
#
#   sync-check.sh [--base DIR] LEDGER_FILE
#   sync-check.sh [--base DIR] --record MASTER [COPY]
#
# LEDGER_FILE is the brain's 00_PUBLISHED.md. Its table needs the columns
# Master, Copy, Kind, Master fingerprint, Copy version and State (header words
# as in the template; "Published" and "By" are ignored here).
#
# Paths are relative to the base folder: the folder that holds the ledger,
# unless --base says otherwise (the same rule as index-diff.sh).
#
# Check mode, per row:
#   file rows        compare the master hash and the copy hash with the ledger
#                    and print one state: in line, copy is stale, copy was
#                    edited, both changed, or missing.
#   confluence rows  check only the master. The page version has to be read
#                    through the Atlassian connector and compared by the model.
#   diverged rows    are not checked: the copy has become its own master.
#
# Under each checked row it says where that copy's comments are. For a .docx copy
# it counts the comments in word/comments.xml and the tracked changes in
# word/document.xml, so open review comments show up in every check.
#
# --record prints the current fingerprints of MASTER and, if given, COPY, in the
# form the ledger uses (sha256:<hex>). Use it to fill in a row after a publish.
#
# A fingerprint in the ledger may be shortened to its first 12 or more hex
# characters. The script only reads; it never writes the ledger or any file.
# Exit 0 after a check or a record, 2 on bad arguments.
#
# Works with bash 3.2 (the macOS default). Needs awk and shasum or sha256sum;
# unzip for the Word counts.
set -u

usage() { sed -n '2,34p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }

if command -v shasum >/dev/null 2>&1; then
  hash_file() { shasum -a 256 "$1" | awk '{print $1}'; }
elif command -v sha256sum >/dev/null 2>&1; then
  hash_file() { sha256sum "$1" | awk '{print $1}'; }
else
  echo "Neither shasum nor sha256sum is available." >&2; exit 2
fi

base=""; record=0
while [ $# -gt 0 ]; do
  case "$1" in
    --base) [ $# -ge 2 ] || usage; base="$2"; shift 2 ;;
    --record) record=1; shift ;;
    -h|--help) usage ;;
    --) shift; break ;;
    -*) echo "Unknown option: $1" >&2; usage ;;
    *) break ;;
  esac
done

# --- record mode -------------------------------------------------------------
if [ "$record" -eq 1 ]; then
  [ $# -ge 1 ] && [ $# -le 2 ] || usage
  [ -n "$base" ] || base="."
  [ -d "$base" ] || { echo "Base folder not found: $base" >&2; exit 2; }
  label=master
  for p in "$@"; do
    if [ -f "$base/$p" ]; then
      printf '%-7s %s  sha256:%s\n' "$label" "$p" "$(hash_file "$base/$p")"
    else
      printf '%-7s %s  missing\n' "$label" "$p"
    fi
    label=copy
  done
  exit 0
fi

# --- check mode --------------------------------------------------------------
[ $# -eq 1 ] || usage
ledger="$1"
[ -f "$ledger" ] || { echo "Ledger file not found: $ledger" >&2; exit 2; }
[ -n "$base" ] || base="$(dirname "$ledger")"
[ -d "$base" ] || { echo "Base folder not found: $base" >&2; exit 2; }
base="$(cd "$base" && pwd)"

# Rows -> master<TAB>copy<TAB>kind<TAB>masterfp<TAB>copyver<TAB>state
rows="$(awk -F'|' '
  function trim(s) { gsub(/^[ \t]+|[ \t]+$/, "", s); return s }
  function unq(s) { s = trim(s); if (match(s, /`[^`]+`/)) return substr(s, RSTART + 1, RLENGTH - 2); return s }
  /^[ \t]*\|/ {
    if (!hdr) {
      for (i = 2; i < NF; i++) {
        h = tolower(trim($i))
        if (h ~ /^master fingerprint/) mf = i
        else if (h ~ /^master/) mc = i
        else if (h ~ /^copy version/) cv = i
        else if (h ~ /^copy/) cc = i
        else if (h ~ /^kind/) kc = i
        else if (h ~ /^state/) sc = i
      }
      if (mc && cc && kc && mf && cv) hdr = 1
      next
    }
    if ($0 ~ /^[ \t]*\|[ \t:|-]+\|[ \t]*$/) next
    m = unq($mc); if (m == "") next
    printf "%s\t%s\t%s\t%s\t%s\t%s\n", m, unq($cc), tolower(trim($kc)), unq($mf), unq($cv), (sc ? tolower(trim($sc)) : "")
    next
  }
  hdr && !/^[ \t]*\|/ { hdr = 0; mc = cc = kc = mf = cv = sc = 0 }
' "$ledger")"

fp_matches() { # ledger value, current hex
  local want="${1#sha256:}"; want="${want%…}"; want="${want%...}"
  [ ${#want} -ge 12 ] || return 1
  case "$2" in "$want"*) return 0 ;; esac
  return 1
}

# How to find the change requests that live in a copy, and for Word the counts.
comment_hint() { # kind, copy
  case "$1" in
    confluence)
      echo "                  check comments: inline and footer comments through the Atlassian connector" ;;
    *)
      case "$2" in
        *.docx|*.DOCX)
          if command -v unzip >/dev/null 2>&1 && unzip -tq "$base/$2" >/dev/null 2>&1; then
            nc=$(unzip -p "$base/$2" word/comments.xml 2>/dev/null | grep -o '<w:comment ' | wc -l | tr -d ' ')
            nt=$(unzip -p "$base/$2" word/document.xml 2>/dev/null | grep -oE '<w:(ins|del) ' | wc -l | tr -d ' ')
            echo "                  check comments: Word comments.xml has $nc comment(s); document.xml has $nt tracked change(s)"
            n_wcom=$((n_wcom + nc)); n_wtrk=$((n_wtrk + nt))
          else
            echo "                  check comments: Word comments.xml (not a readable .docx file)"
          fi ;;
        *.html|*.htm|*.HTML)
          echo "                  check comments: the web app's comment file or export, as the brain's CLAUDE.md names it" ;;
        *)
          echo "                  check comments: none for this file type; a direct edit shows as \"copy was edited\"" ;;
      esac ;;
  esac
}

n_wcom=0; n_wtrk=0
n_in=0; n_stale=0; n_edited=0; n_both=0; n_missing=0; n_conf=0; n_div=0; n_bad=0
echo "Ledger: $ledger"
echo "Base:   $base"
echo
while IFS="$(printf '\t')" read -r master copy kind mfp cver state; do
  [ -n "$master" ] || continue
  case "$state" in
    diverged*)
      echo "[diverged]        $master -> $copy  (own master now; not checked)"
      n_div=$((n_div+1)); continue ;;
  esac
  if [ ! -f "$base/$master" ]; then
    echo "[missing]         $master -> $copy  (master not found)"
    n_missing=$((n_missing+1)); continue
  fi
  mnow="$(hash_file "$base/$master")"
  if fp_matches "$mfp" "$mnow"; then mchg=no; else mchg=yes; fi
  case "$kind" in
    file)
      if [ ! -f "$base/$copy" ]; then
        echo "[missing]         $master -> $copy  (copy not found)"
        n_missing=$((n_missing+1)); continue
      fi
      cnow="$(hash_file "$base/$copy")"
      if fp_matches "$cver" "$cnow"; then cchg=no; else cchg=yes; fi
      case "$mchg/$cchg" in
        no/no)   echo "[in line]         $master -> $copy";            n_in=$((n_in+1)) ;;
        yes/no)  echo "[copy is stale]   $master -> $copy";            n_stale=$((n_stale+1)) ;;
        no/yes)  echo "[copy was edited] $master -> $copy";            n_edited=$((n_edited+1)) ;;
        yes/yes) echo "[both changed]    $master -> $copy";            n_both=$((n_both+1)) ;;
      esac
      comment_hint file "$copy" ;;
    confluence)
      echo "[confluence]      $master -> $copy  master changed: $mchg — check the page version through the connector (ledger: $cver)"
      comment_hint confluence "$copy"
      n_conf=$((n_conf+1)) ;;
    *)
      echo "[unknown kind]    $master -> $copy  (kind '$kind'; expected file or confluence)"
      n_bad=$((n_bad+1)) ;;
  esac
done <<ROWS
$rows
ROWS

echo
echo "in line: $n_in · copy is stale: $n_stale · copy was edited: $n_edited · both changed: $n_both · missing: $n_missing · confluence to check: $n_conf · diverged: $n_div"
[ "$n_bad" -eq 0 ] || echo "unknown kind: $n_bad"
echo "Word review comments: $n_wcom · Word tracked changes: $n_wtrk (each one is a change request; see the reconcile mode)"
exit 0
