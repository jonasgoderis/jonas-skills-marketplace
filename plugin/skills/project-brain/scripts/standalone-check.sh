#!/usr/bin/env bash
# Checks a rendered copy for anything its reader cannot open or should not see.
#
#   standalone-check.sh [--patterns FILE] COPY_FILE
#
# Run it on a copy before it is published or sent: a Word document, an HTML or
# Markdown file, or the text of a Confluence page saved to a file first.
# COPY_FILE may be .md, .markdown, .html, .htm, .txt or .docx. For .docx the
# script reads the body, the comments, the headers, the footers, the footnotes
# and the endnotes (with unzip -p) and strips the XML tags.
#
# It reports every hit with its place and the text around it:
#   [[ and ![[ (wikilinks and embeds), /Users/, ~/, file://, links to .md
#   files, the brain's file names (00_START_HERE, 00_DOCUMENT_INDEX,
#   00_CHANGELOG, 00_PUBLISHED, CLAUDE.md), the words "vault" and
#   "Superseded", and internal citations such as [IN-04 §1.7] or [WD-12].
#
# --patterns FILE adds one extended regular expression per line, for example a
# project's own names. Empty lines and lines starting with # are ignored.
#
# Exit 0 when the copy is clean, 1 when hits were found, 2 on bad arguments.
# The script only reads.
#
# Works with bash 3.2 (the macOS default). Needs awk; unzip for .docx.
set -u

usage() { sed -n '2,23p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }

patterns=""
while [ $# -gt 0 ]; do
  case "$1" in
    --patterns) [ $# -ge 2 ] || usage; patterns="$2"; shift 2 ;;
    -h|--help) usage ;;
    --) shift; break ;;
    -*) echo "Unknown option: $1" >&2; usage ;;
    *) break ;;
  esac
done
[ $# -eq 1 ] || usage
copy="$1"
[ -f "$copy" ] || { echo "File not found: $copy" >&2; exit 2; }
[ -z "$patterns" ] || [ -f "$patterns" ] || { echo "Patterns file not found: $patterns" >&2; exit 2; }

tmp="${TMPDIR:-/tmp}/standalone-check.$$"
mkdir -p "$tmp" || exit 2
trap 'rm -rf "$tmp"' EXIT
text="$tmp/text"   # lines of: place<TAB>text

# XML of one Word part -> plain lines, one per paragraph or comment.
xml_to_lines() { # part label
  awk -v label="$1" '
    { buf = buf $0 " " }
    END {
      gsub(/<\/w:p>|<\/w:comment>|<w:br[^>]*>|<w:tab[^>]*>/, "\n", buf)
      gsub(/<[^>]*>/, "", buf)
      gsub(/&lt;/, "<", buf); gsub(/&gt;/, ">", buf); gsub(/&quot;/, "\"", buf)
      gsub(/&apos;/, "\047", buf); gsub(/&amp;/, "\\&", buf)
      n = split(buf, lines, "\n")
      for (i = 1; i <= n; i++) {
        l = lines[i]; gsub(/^[ \t]+|[ \t]+$/, "", l)
        if (l != "") printf "%s, paragraph %d\t%s\n", label, i, l
      }
    }'
}

case "$copy" in
  *.docx|*.DOCX)
    command -v unzip >/dev/null 2>&1 || { echo "unzip is needed for .docx files." >&2; exit 2; }
    parts="$(unzip -Z1 "$copy" 2>/dev/null)" || { echo "Not a readable .docx (zip) file: $copy" >&2; exit 2; }
    : > "$text"
    printf '%s\n' "$parts" | while IFS= read -r part; do
      case "$part" in
        word/document.xml)  label="body" ;;
        word/comments.xml)  label="comments" ;;
        word/footnotes.xml) label="footnotes" ;;
        word/endnotes.xml)  label="endnotes" ;;
        word/header*.xml)   label="header (${part#word/})" ;;
        word/footer*.xml)   label="footer (${part#word/})" ;;
        *) continue ;;
      esac
      unzip -p "$copy" "$part" | xml_to_lines "$label" >> "$text"
    done
    ;;
  *.md|*.markdown|*.html|*.htm|*.txt|*.MD|*.HTML|*.TXT)
    awk '{ printf "line %d\t%s\n", NR, $0 }' "$copy" > "$text" ;;
  *)
    echo "Unsupported file type: $copy (use .md, .html, .txt or .docx)" >&2; exit 2 ;;
esac

# label<TAB>regex<TAB>ignore-case
rules="$tmp/rules"
{
  printf 'wikilink or embed\t\\[\\[\t0\n'
  printf 'local path\t/Users/\t0\n'
  printf 'home path\t(^|[^A-Za-z0-9])~/\t0\n'
  printf 'file link\tfile://\t1\n'
  printf 'link to a .md file\t\\.md\\)\t1\n'
  printf 'brain file name\t00_(START_HERE|DOCUMENT_INDEX|CHANGELOG|PUBLISHED)\t1\n'
  printf 'brain file name\tCLAUDE\\.md\t1\n'
  printf 'the word "vault"\t(^|[^a-z])vault([^a-z]|$)\t1\n'
  printf 'the word "Superseded"\t(^|[^a-z])superseded([^a-z]|$)\t1\n'
  printf 'internal citation\t\\[[A-Z][A-Z][A-Z]?[A-Z]?-[0-9]+([^0-9A-Za-z]|$)\t0\n'
  if [ -n "$patterns" ]; then
    while IFS= read -r p || [ -n "$p" ]; do
      case "$p" in ''|'#'*) continue ;; esac
      printf 'project pattern: %s\t%s\t0\n' "$p" "$p"
    done < "$patterns"
  fi
} > "$rules"

hits=0
echo "Checking: $copy"
while IFS="$(printf '\t')" read -r label regex icase; do
  out="$(RX="$regex" IC="$icase" LB="$label" awk -F'\t' '
    {
      t = $2; s = (ENVIRON["IC"] == 1) ? tolower(t) : t
      rx = (ENVIRON["IC"] == 1) ? tolower(ENVIRON["RX"]) : ENVIRON["RX"]
      if (match(s, rx)) {
        from = RSTART - 40; if (from < 1) from = 1
        ctx = substr(t, from, RLENGTH + 80)
        printf "HIT  %s  (%s): %s\n", ENVIRON["LB"], $1, ctx
      }
    }' "$text")"
  if [ -n "$out" ]; then
    printf '%s\n' "$out"
    hits=$((hits + $(printf '%s\n' "$out" | wc -l | tr -d ' ')))
  fi
done < "$rules"

echo
if [ "$hits" -eq 0 ]; then
  echo "Clean: no internal references found."
  exit 0
fi
echo "$hits hit(s). Fix them in the rendered copy, or have the user accept each one, before publishing."
exit 1
