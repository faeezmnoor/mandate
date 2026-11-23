#!/usr/bin/env bash
# Stop: on a close/* branch, refuse unless STATE.md has a committed change since the merge-base with the default
# branch (no gates.md is needed). On a slice/* branch, refuse unless it has a merge-base with the default branch (resolved from
# origin/HEAD, falling back to main and origin/main), docs/slices/<id>-<slug>/gates.md exists, has gate rows, and
# every row's EVIDENCE column (header matched in any case) holds a gate-check stamp whose commit exists and is an
# ancestor of HEAD. A stamp ending ` target=<folder>` (gate-check --target) gets the same two checks in the
# repository named by the ledger's `Target: <path>` line (relative to the repository root, before the table),
# which must be that repository's top level with the same folder name; no such line is a refusal. STATE.md is not asked for: it is written at the CLOSE after the merge.
# A detached HEAD carrying commits that are not on main is refused. When stop_hook_active is true
# (Claude Code is already continuing because of a Stop hook), allow with one warning line before any other
# check, so nothing unmet or unreadable can trap the session in a block loop. A working folder that does not
# exist (removed under the session) has nothing to check: allow with one line.
source "${0%/*}/lib.sh"
guard_init state-and-gates-guard git
STAMP='^[0-9a-f]{7,40} [0-9]{4}-[0-9]{2}-[0-9]{2}T[^ ]+ exit=[0-9]+( target=[A-Za-z0-9._-]+)?$'
if [ "$(jq -r '.stop_hook_active == true' <<<"$INPUT")" = true ]; then
  printf 'WARN [state-and-gates-guard]: repeat stop allowed; the refusal before it named what is unmet\n' >&2
  exit 0
fi
cwd=$(jq -r '.cwd // empty' <<<"$INPUT")
if [ -n "$cwd" ] && [ ! -e "$cwd" ]; then
  printf 'NOTE [state-and-gates-guard]: %s does not exist; nothing to check\n' "${cwd//$'\n'/ }" >&2
  exit 0
fi
[ -n "$cwd" ] && { cd "$cwd" 2>/dev/null || die "cannot cd to $cwd"; }
root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 0   # not a repo: nothing to guard
cd "$root" || die "cannot cd to $root"
# The default branch: the remote HEAD symref (origin/HEAD -> origin/<name>), local <name> first; else main, origin/main.
main=""
cands=()
if sym=$(git symbolic-ref -q refs/remotes/origin/HEAD 2>/dev/null) && [ -n "${sym#refs/remotes/origin/}" ]; then
  cands+=("${sym#refs/remotes/origin/}" "origin/${sym#refs/remotes/origin/}")
fi
cands+=(main origin/main)
for ref in "${cands[@]}"; do git rev-parse -q --verify "$ref^{commit}" >/dev/null && { main=$ref; break; }; done

msgs=()
if ! branch=$(git symbolic-ref -q --short HEAD); then
  # Detached: refuse when HEAD holds commits that main does not (unrecorded slice work).
  [ -n "$main" ] && ! git merge-base --is-ancestor HEAD "$main" &&
    msgs+=("detached HEAD at $(git rev-parse --short HEAD) holds commits not on $main; check out the slice branch")
  branch=""
fi
case $branch in slice/*|close/*) ;; *) [ "${#msgs[@]}" -eq 0 ] && exit 0 ;; esac

if [ -n "$branch" ] && [ -z "$main" ]; then
  msgs+=("no default branch (origin/HEAD, main or origin/main) to find the base of $branch")
elif [ -n "$branch" ] && ! base=$(git merge-base HEAD "$main"); then
  msgs+=("no merge-base with $main for $branch")
elif [[ "$branch" == close/* ]]; then
  # A close branch carries STATE.md, written at the CLOSE: a committed change is required.
  git diff --quiet "$base" HEAD -- STATE.md &&
    msgs+=("close branch $branch has no committed STATE.md change since the merge-base with $main")
elif [ -n "$branch" ]; then
  id=${branch#slice/}

  gates="docs/slices/$id/gates.md"
  if [ ! -f "$gates" ]; then
    msgs+=("missing $gates for slice branch $branch")
  else
    ev_col=""; rows=0
    # The ledger's `Target: <path>` line (before the table; relative to the repository root) names a --target repository.
    tpath=$(awk '/^[[:space:]]*\|/ { exit } /^Target:/ { sub(/^Target:[[:space:]]*/, ""); sub(/[[:space:]]+$/, ""); print; exit }' "$gates")
    while IFS= read -r line; do
      l=${line//\\|/$'\036'}                      # keep escaped pipes inside their cell
      IFS='|' read -r -a cells <<<"$l"
      for ((k = 0; k < ${#cells[@]}; k++)); do    # trim each cell
        c=${cells[k]}; c=${c#"${c%%[![:space:]]*}"}; cells[k]=${c%"${c##*[![:space:]]}"}
      done
      first=${cells[1]}
      if [ -z "$ev_col" ]; then
        for ((k = 1; k < ${#cells[@]}; k++)); do
          [ "$(tr '[:lower:]' '[:upper:]' <<<"${cells[k]}")" = EVIDENCE ] && ev_col=$k
        done
        [ -n "$ev_col" ] && continue
      fi
      case $first in Gate|:*|-*|"") continue ;; esac
      [ -n "$ev_col" ] || continue
      rows=$((rows + 1))
      ev=${cells[ev_col]}
      if [ -z "$ev" ]; then msgs+=("gate $first has empty EVIDENCE")
      elif ! [[ "$ev" =~ $STAMP ]]; then msgs+=("gate $first EVIDENCE is not a gate-check stamp: ${ev:0:60}")
      elif [[ "$ev" == *" target="* ]]; then
        # A --target stamp: the same two checks, made in the repository the ledger's Target: line names.
        if [ -z "$tpath" ]; then msgs+=("gate $first stamp names target=${ev##*target=} but $gates has no Target: line")
        elif ! tdir=$(cd "$root/$tpath" 2>/dev/null && pwd -P) || [ "$(cd "$(git -C "$tdir" rev-parse --show-toplevel 2>/dev/null)" 2>/dev/null && pwd -P)" != "$tdir" ]; then
          msgs+=("gate $first Target: $tpath is not a git repository (its top level)")
        elif [ "${tdir##*/}" != "${ev##*target=}" ]; then msgs+=("gate $first stamp folder name ${ev##*target=} differs from the Target: folder name ${tdir##*/}")
        elif ! git -C "$tdir" cat-file -e "${ev%% *}^{commit}" 2>/dev/null; then msgs+=("gate $first stamp names no commit in the Target: repository: ${ev%% *}")
        elif ! git -C "$tdir" merge-base --is-ancestor "${ev%% *}" HEAD; then msgs+=("gate $first stamp commit ${ev%% *} is not an ancestor of the Target: repository's HEAD")
        fi
      elif ! git cat-file -e "${ev%% *}^{commit}" 2>/dev/null; then msgs+=("gate $first stamp names no commit: ${ev%% *}")
      elif ! git merge-base --is-ancestor "${ev%% *}" HEAD; then msgs+=("gate $first stamp commit ${ev%% *} is not an ancestor of HEAD")
      fi
    done < <(grep -E '^[[:space:]]*\|' "$gates")
    [ -n "$ev_col" ] || msgs+=("$gates has no EVIDENCE column")
    [ "$rows" -gt 0 ] || msgs+=("$gates has no gate rows")
  fi
fi

[ "${#msgs[@]}" -eq 0 ] && exit 0
die "$(IFS=';'; echo "${msgs[*]}")"
