#!/usr/bin/env bash
# PreToolUse Agent|Task: a dispatch must cite an existing, filled docs/slices/<id>-<slug>/brief.md (absolute, or
# relative to the payload cwd, to a worktree of cwd's own repository, or to a worktree of a repository directly under
# cwd) as a whole path whose realpath (symlinks and ".." resolved) is under cwd, a worktree of cwd's repository or one
# of those worktrees, and carry "Tier: A|B|C" at a line start or after a space, "." or ";". Other tools pass through.
# Every candidate is examined; the first filled brief passes. A brief is unfilled while its folder starts with "_", while
# the template's title or Intake Goal line is still in place, or while it is empty (unfilled(), below); a dispatch citing
# only unfilled briefs is refused naming the template. "Task" is the subagent tool's older name. A prompt whose first line is
# "Brief: none (read-only)" passes with the tier marker only for a read-only role (below).
source "${0%/*}/lib.sh"
guard_init dispatch-guard
tool=$(jq -r '.tool_name // empty' <<<"$INPUT")
case $tool in Agent|Task) ;; *) exit 0 ;; esac
prompt=$(jq -r '.tool_input.prompt | if type == "string" then . else error("not a string") end' <<<"$INPUT" 2>/dev/null) \
  || die "tool_input.prompt is not a string"
cwd=$(jq -r '.cwd // empty' <<<"$INPUT")
[ -n "$cwd" ] && [ -d "$cwd" ] || die "payload cwd is missing, cannot resolve the brief path"

grep -Eq '(^|[[:space:].;])Tier:[[:space:]]*[ABC]([^A-Za-z0-9_]|$)' <<<"$prompt" \
  || die "prompt lacks a 'Tier: A|B|C' marker (at a line start or after a space, '.' or ';')"

# Read-only dispatch with no open slice (cold-start, audits, lookups): the first line is exactly
# "Brief: none (read-only)", and the dispatch is a read-only role: tool_input.subagent_type is one of
# READONLY_TYPES, or a line starting "Role:" names reviewer, challenger, qa or search as a whole word.
# It may never name the builder, designer or debugger role, as a whole word, in the prompt or the type.
READONLY_TYPES=" search Explore claude-code-guide mandate:search mandate:reviewer mandate:challenger mandate:qa "
first=${prompt%%$'\n'*}; first=${first%$'\r'}
if [ "$first" = "Brief: none (read-only)" ]; then
  role=$(jq -r '.tool_input.subagent_type // empty | tostring' <<<"$INPUT")
  grep -Eiq '(^|[^A-Za-z0-9_])(builder|designer|debugger)([^A-Za-z0-9_]|$)' <<<"$prompt"$'\n'"$role" \
    && die "a 'Brief: none (read-only)' dispatch names the builder, designer or debugger role; cite a docs/slices/<id>-<slug>/brief.md"
  case $READONLY_TYPES in *" $role "*) exit 0 ;; esac
  grep -Eiq '^Role:[[:space:]]*(reviewer|challenger|qa|search)([^A-Za-z0-9_-]|$)' <<<"$prompt" && exit 0
  die "a 'Brief: none (read-only)' dispatch must be a read-only role: subagent_type search, Explore, claude-code-guide or mandate:search|reviewer|challenger|qa, or a 'Role:' line naming reviewer, challenger, qa or search"
fi

# Roots a brief may live under: cwd and every worktree of its repository (builders use sibling worktrees).
worktrees() { # <dir>: print the physical path of each existing worktree of dir's repository
  local w
  while IFS= read -r w; do
    [ -d "$w" ] && (cd -P "$w" && pwd -P)
  done < <(git -C "$1" worktree list --porcelain 2>/dev/null | sed -n 's/^worktree //p')
}
here=$(cd -P "$cwd" && pwd -P)
roots=("$here")
bases=("$cwd")            # where a relative path is resolved: cwd, the other worktrees of its repository, then each
if command -v git >/dev/null 2>&1; then  # worktree of a repository directly under it; none adds a root
  own=$(cd -P "$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null || echo "$cwd")" && pwd -P)  # cwd's own worktree
  while IFS= read -r w; do roots+=("$w"); [ "$w" = "$own" ] || bases+=("$w"); done < <(worktrees "$cwd")
  for d in "$cwd"/*/; do
    [ -e "$d.git" ] || continue
    while IFS= read -r w; do roots+=("$w"); bases+=("$w"); done < <(worktrees "$d")
  done
fi

# unfilled <file> : exit 0 when the brief is still the template or empty: its first "# " line is the template's own title
# line, or the goal of the first "Goal, restated:" line inside "## Intake" is the template's placeholder and nothing else,
# or it holds nothing beyond its header (blank lines, comments on one line or across lines, the title and a Status line).
# The Goal counts as the placeholder also when only a full stop follows it.
unfilled() {
  awk 'cm { if (/-->/) cm=0; next }
    /^[ \t\r]*$/ {next}
    !t && /^# / {t=1; l=$0; sub(/[ \t\r]+$/, "", l); if (l == "# <id> · <slug> — brief") u=1; next}
    /^<!--/ && !/-->/ {cm=1; next}
    /^<!--.*-->[ \t\r]*$/ || /^Status:/ {next}
    {c=1}
    /^## / {i = ($0 ~ /^## Intake/)}
    i && !g && /^Goal, restated:/ {g=1; v=$0; sub(/^Goal, restated:[ \t]*/, "", v); sub(/[ \t]*·[ \t]*Confirmed.*$/, "", v)
      gsub(/`/, "", v); sub(/[ \t\r]+$/, "", v); sub(/[.]$/, "", v); if (v == "<two or three sentences>") u=1}
    END {exit (u || !c) ? 0 : 1}' "$1"
}

B="[[:space:]\"'(\`]"          # may precede the path
E="[[:space:]\"'\`).,;:]"      # may follow it
P="[^[:space:]\"'\`()]"        # path characters
tried=() blank=()
while IFS= read -r m; do
  [ -n "$m" ] || continue
  [[ "$m" =~ ^$B ]] && m=${m:1}
  [[ "$m" =~ $E$ ]] && m=${m%?}
  if [[ "$m" == /* ]]; then cands=("$m"); else cands=(); for b in "${bases[@]}"; do cands+=("$b/$m"); done; fi
  for f in "${cands[@]}"; do
    tried+=("$f")
    [ -f "$f" ] && rp=$(realpath_of "$f") || continue
    for r in "${roots[@]}"; do
      [[ "$rp" == "$r"/* ]] || continue
      slice=${rp##*/docs/slices/}
      if [[ "$slice" == _* ]] || unfilled "$rp"; then blank+=("$f"); else exit 0; fi
      break
    done
  done
done < <(grep -oE "(^|$B)(/$P*/)?($P+/)?docs/slices/$P+/brief\.md($E|\$)" <<<"$prompt")
[ ${#tried[@]} -gt 0 ] || die "prompt cites no docs/slices/<id>-<slug>/brief.md path"
# The refusals name every path, so they are not cut at die's 300 characters (one line, at most 2000).
if [ ${#blank[@]} -gt 0 ]; then
  msg="brief is still the unfilled template, or empty, at ${blank[*]}: fill its title and the Intake section's Goal line in docs/slices/<id>-<slug>/brief.md (a folder starting with _ is the template itself)"
else
  msg="brief not found at ${tried[*]} (or outside cwd and the worktrees of its repositories)"
fi
printf 'BLOCKED [%s]: %s\n' "$RULE" "${msg:0:2000}" >&2
exit 2
