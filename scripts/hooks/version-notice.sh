#!/usr/bin/env bash
# version-notice.sh — SessionStart hook (hooks/hooks.json). When the project's .mandate/VERSION is older than the
# plugin's VERSION, it prints one line on stdout, which Claude Code adds to the agent's context; the line asks the agent
# to tell the person it works for. Equal or newer: nothing. It refuses nothing and always exits 0; it reads no payload,
# needs no jq (bash builtins only, no lib.sh), reaches no network and runs nothing taken from a file. It reads only the
# first line of each VERSION file, at most 40 characters of it, only of a regular file, and prints nothing from a file
# but a validated x.y.z. Each part has at most nine digits, so the arithmetic below cannot overflow. Silent in a folder
# without .mandate/ (such as Mandate's own repository). The project is CLAUDE_PROJECT_DIR, else the working folder.

# first_version <file>: the file's first line when the file is a regular file and that line is x.y.z; else fails. The read
# stops after 40 characters (a valid line has at most 29 and its line end), so a large file costs no time.
first_version() {
  local line=""
  [ -f "$1" ] || return 1
  IFS= read -r -n 40 line < "$1" || [ -n "$line" ] || return 1
  line=${line%$'\r'}
  [[ $line =~ ^[0-9]{1,9}\.[0-9]{1,9}\.[0-9]{1,9}$ ]] || return 1
  printf '%s' "$line"
}

# older <a> <b>: true when a is lower than b, compared as numbers part by part (0.9.0 is older than 0.10.0).
older() {
  local IFS=. i
  local -a a b
  read -r -a a <<<"$1"
  read -r -a b <<<"$2"
  for i in 0 1 2; do
    if (( 10#${a[i]} < 10#${b[i]} )); then return 0; fi
    if (( 10#${a[i]} > 10#${b[i]} )); then return 1; fi
  done
  return 1
}

main() {
  local plugin=${CLAUDE_PLUGIN_ROOT:-} project=${CLAUDE_PROJECT_DIR:-$PWD} v p
  [ -n "$plugin" ] || return 0
  [ -d "$project/.mandate" ] || return 0
  v=$(first_version "$project/.mandate/VERSION") || return 0
  p=$(first_version "$plugin/VERSION") || return 0
  older "$v" "$p" || return 0
  printf '%s\n' "Mandate: this project's .mandate/ copies are version $v, older than the plugin's $p. Tell the user that the project can be upgraded: section 6 of docs/quick-start.md in the plugin's folder, \"Upgrading\", gives the steps, and CHANGELOG.md there says what changed and what a project must change."
}

main 2>/dev/null
exit 0
