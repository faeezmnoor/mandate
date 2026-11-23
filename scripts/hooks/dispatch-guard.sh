#!/usr/bin/env bash
# PreToolUse Agent|Task: a dispatch must cite an existing docs/slices/<id>-<slug>/brief.md (absolute, or
# relative to the payload cwd or to a worktree of a repository directly under cwd) as a whole path whose
# realpath (symlinks and ".." resolved) is under cwd, a worktree of cwd's repository or one of those
# worktrees, and carry "Tier: A|B|C" at a line start or after a space, "." or ";". Other tools pass through.
# "Task" is the subagent tool's older name. A prompt whose first line is "Brief: none (read-only)" passes
# with the tier marker only for a read-only role (below).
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
roots=("$(cd -P "$cwd" && pwd -P)")
bases=("$cwd")            # where a relative path is resolved: cwd, then each worktree of a repository directly under it
if command -v git >/dev/null 2>&1; then
  while IFS= read -r w; do roots+=("$w"); done < <(worktrees "$cwd")
  for d in "$cwd"/*/; do
    [ -e "$d.git" ] || continue
    while IFS= read -r w; do roots+=("$w"); bases+=("$w"); done < <(worktrees "$d")
  done
fi

B="[[:space:]\"'(\`]"          # may precede the path
E="[[:space:]\"'\`).,;:]"      # may follow it
P="[^[:space:]\"'\`()]"        # path characters
found="" tried=()
while IFS= read -r m; do
  [ -n "$m" ] || continue
  [[ "$m" =~ ^$B ]] && m=${m:1}
  [[ "$m" =~ $E$ ]] && m=${m%?}
  if [[ "$m" == /* ]]; then cands=("$m"); else cands=(); for b in "${bases[@]}"; do cands+=("$b/$m"); done; fi
  for f in "${cands[@]}"; do
    tried+=("$f")
    [ -f "$f" ] && rp=$(realpath_of "$f") || continue
    for r in "${roots[@]}"; do [[ "$rp" == "$r"/* ]] && { found=$f; break 3; }; done
  done
done < <(grep -oE "(^|$B)(/$P*/)?($P+/)?docs/slices/$P+/brief\.md($E|\$)" <<<"$prompt")
[ -n "$found" ] && exit 0
[ ${#tried[@]} -gt 0 ] || die "prompt cites no docs/slices/<id>-<slug>/brief.md path"
# The refusal names every path tried, so it is not cut at die's 300 characters (one line, at most 2000).
msg="brief not found at ${tried[*]} (or outside cwd and the worktrees of its repositories)"
printf 'BLOCKED [%s]: %s\n' "$RULE" "${msg:0:2000}" >&2
exit 2
