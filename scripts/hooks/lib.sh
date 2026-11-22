# Shared by the three hooks. Fail closed: any problem exits 2 with one line naming the rule.
# Contract (Claude Code hooks): JSON on stdin; exit 2 + stderr message blocks. Any other
# non-zero exit, and an outer (hooks.json) timeout, are NON-blocking, so this file maps every
# failure to exit 2 itself. Inner timeout is 8s (timeout, gtimeout, or the bash watchdog below); hooks.json gives each hook 10s or more, so the
# inner timeout always fires first. HOOK_TIMEOUT may only lower it (1-8s), for tests.
export LC_ALL=C
HOOK_INNER_TIMEOUT=8
[ "${1:-}" = __hook_inner__ ] && HOOK_IS_INNER=1
die() { local m=${1//$'\n'/ }; printf 'BLOCKED [%s]: %s\n' "${RULE:-hook}" "${m:0:300}" >&2; exit 2; }

# watchdog_run <seconds> : the fallback when neither timeout nor gtimeout exists (stock macOS). Runs the calling
# script's inner pass in the background on this stdin; a watchdog sends TERM after <seconds> and KILL a second later.
# Returns the inner exit code (143 or 137 when the watchdog stopped it).
watchdog_run() {
  command -v sleep >/dev/null 2>&1 || die "no timeout, gtimeout or sleep on PATH, cannot run guarded"
  local s=$1 pid wd rc
  exec 3<&0
  "${BASH:-/bin/bash}" "$0" __hook_inner__ <&3 &
  pid=$!
  ( trap 'kill "$sp" 2>/dev/null; exit 0' TERM
    sleep "$s" & sp=$!; wait "$sp"
    kill -TERM "$pid" 2>/dev/null || exit 0
    sleep 1 & sp=$!; wait "$sp"; kill -KILL "$pid" 2>/dev/null ) >/dev/null 2>&1 &
  wd=$!
  wait "$pid"; rc=$?
  kill -TERM "$wd" 2>/dev/null; wait "$wd" 2>/dev/null
  exec 3<&-
  return "$rc"
}

# guard_init <rule-name> [required-tool...] : re-runs the calling script under a timeout, checks
# jq and the named tools, reads stdin into $INPUT and requires it to be a JSON object.
guard_init() {
  RULE=$1; shift
  if [ -z "${HOOK_IS_INNER:-}" ]; then
    local t="" s=${HOOK_TIMEOUT:-$HOOK_INNER_TIMEOUT} rc
    case $s in [1-8]) ;; *) s=$HOOK_INNER_TIMEOUT ;; esac
    command -v timeout >/dev/null 2>&1 && t=timeout
    [ -z "$t" ] && command -v gtimeout >/dev/null 2>&1 && t=gtimeout
    if [ -n "$t" ]; then
      "$t" -k 1 "$s" "${BASH:-/bin/bash}" "$0" __hook_inner__
      rc=$?
    else
      watchdog_run "$s"
      rc=$?
    fi
    case $rc in
      0|2) exit "$rc" ;;
      124|137|143) die "timed out after ${s}s" ;;
      *) die "internal error (exit $rc)" ;;
    esac
  fi
  local dep
  for dep in jq "$@"; do
    command -v "$dep" >/dev/null 2>&1 || die "$dep is required and missing"
  done
  IFS= read -r -d '' INPUT || true
  jq -e 'type == "object"' >/dev/null 2>&1 <<<"$INPUT" || die "stdin is not a JSON object"
}

# realpath_of FILE : print FILE's physical path (every symlink and ".." resolved); fail if a directory
# on the way does not exist. FILE must contain a "/".
realpath_of() {
  local f=$1 d l i=0
  while :; do
    d=$(cd -P "${f%/*}" 2>/dev/null && pwd -P) || return 1
    f=$d/${f##*/}
    [ -L "$f" ] || break
    i=$((i + 1)); [ "$i" -gt 40 ] && return 1
    l=$(readlink "$f"); case $l in /*) f=$l ;; *) f=$d/$l ;; esac
  done
  printf '%s\n' "$f"
}
