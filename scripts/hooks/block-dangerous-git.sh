#!/usr/bin/env bash
# PreToolUse Bash: refuse force-push and remote deletes, reset --hard, rm -rf, git add -A / ., checkout
# -f / -- <path> / ., switch --discard-changes, restore . / --source, clean -f / -d, branch -D, stash
# drop / clear, worktree remove --force, update-ref -d, find -delete. A long option also matches as any
# prefix of it (--har, even --h, is --hard), since git accepts unambiguous abbreviations.
# The command is tokenised (shellwords.sh), never pattern-matched as text: quoted flags still count,
# a commit message or heredoc body is data, and wrappers (bash -c, eval, xargs, env, sudo, nice, timeout,
# script, watch, $( ) ...; see wrapper_opts) are unwrapped and scanned as commands.
source "${0%/*}/lib.sh"
source "${0%/*}/shellwords.sh"
guard_init block-dangerous-git
cmd=$(jq -r '.tool_input.command | if type == "string" then . else error("not a string") end' <<<"$INPUT" 2>/dev/null) \
  || die "tool_input.command is not a string"
refuse() { die "$1 refused: $cmd"; }

DEPTH=0
scan_string() {
  DEPTH=$((DEPTH+1)); [ "$DEPTH" -gt 12 ] && die "command nesting too deep to inspect: $cmd"
  sw_tokenize "$1"
  local -a toks=("${TOKS[@]}") hd=("${HDOCS[@]}") subs=("${SUBS[@]}") seg=()
  local t
  for t in "${subs[@]}"; do scan_string "$t"; done
  for t in "${toks[@]}" "$SW_SEP"; do
    if [ "$t" = "$SW_SEP" ]; then
      [ "${#seg[@]}" -gt 0 ] && scan_argv "${seg[@]}"
      seg=()
    else seg+=("$t"); fi
  done
  DEPTH=$((DEPTH-1))
}

scan_argv() {
  local -a a=("$@")
  local b x i
  while [ "${#a[@]}" -gt 0 ]; do
    b=${a[0]##*/}
    if [[ "${a[0]}" =~ ^[A-Za-z_][A-Za-z0-9_]*= ]]; then a=("${a[@]:1}"); continue; fi
    if wrapper_opts "$b"; then
      skip_opts "$WOPTS" "${a[@]:1}"; a=("${REST[@]}")
      case $b in
        timeout) a=("${a[@]:1}") ;;
        script) for ((i = 0; i < ${#OPTN[@]}; i++)); do
                  case ${OPTN[i]} in -c|--command) scan_string "${OPTV[i]}" ;; esac
                done; a=("${a[@]:1}") ;;
        watch) scan_string "${a[*]}" ;;   # and, for watch -x, as argv below
      esac
      continue
    fi
    case $b in
      command) [[ "${a[1]}" == -[vV] ]] && return; skip_opts "" "${a[@]:1}"; a=("${REST[@]}") ;;
      env)
        a=("${a[@]:1}")
        while [ "${#a[@]}" -gt 0 ]; do
          case ${a[0]} in
            -S|--split-string) scan_string "${a[1]}"; a=("${a[@]:2}") ;;
            -S*) scan_string "${a[0]#-S}"; a=("${a[@]:1}") ;;
            -u|-C|--unset|--chdir) a=("${a[@]:2}") ;;
            -*|*=*) a=("${a[@]:1}") ;;
            *) break ;;
          esac
        done ;;
      eval) scan_string "${a[*]:1}"; return ;;
      bash|sh|zsh|dash|ksh) scan_shell "${a[@]:1}"; return ;;
      find)
        for ((i = 1; i < ${#a[@]}; i++)); do
          case ${a[i]} in -delete) refuse "find -delete" ;; -exec|-execdir|-ok|-okdir) scan_argv "${a[@]:i+1}"; return ;; esac
        done; return ;;
      git) scan_git "${a[@]:1}"; return ;;
      rm) if { shortflag r "${a[@]:1}" || shortflag R "${a[@]:1}" || longopt recursive "${a[@]:1}"; } &&
             { shortflag f "${a[@]:1}" || longopt force "${a[@]:1}"; }; then refuse "rm -rf"; fi
          return ;;
      *) return ;;
    esac
  done
}

# A shell: -c STRING, a heredoc body or a <<< string is scanned as commands; a script file is not.
scan_shell() {
  local cflag=0 x prev=""
  for x in "$@"; do
    if [ "$prev" = "<<<" ]; then scan_string "$x"; return; fi
    case $x in
      "$SW_HD"*) scan_string "${hd[${x#"$SW_HD"}]}"; return ;;
      "<<<") ;;
      -o|-O|+o|+O|--rcfile|--init-file) ;;
      -*|+*) [[ "$x" =~ ^-[A-Za-z]*c ]] && cflag=1 ;;
      *) case $prev in -o|-O|+o|+O|--rcfile|--init-file) ;; *) [ "$cflag" = 1 ] && scan_string "$x"; return ;; esac ;;
    esac
    prev=$x
  done
}

# git: skip global options (-C dir, -c k=v, --attr-source tree, --git-dir=..., ...), then judge the subcommand.
scan_git() {
  local -a a=("$@")
  local v
  while [ "${#a[@]}" -gt 0 ]; do
    case ${a[0]} in
      -C|--git-dir|--work-tree|--namespace|--super-prefix|--config-env|--attr-source|--list-cmds) a=("${a[@]:2}") ;;
      -c) git_alias "${a[1]}"; a=("${a[@]:2}") ;;
      -c*) git_alias "${a[0]#-c}"; a=("${a[@]:1}") ;;
      -*) a=("${a[@]:1}") ;;
      *) break ;;
    esac
  done
  local sub=${a[0]}; a=("${a[@]:1}")
  case $sub in
    push) if longopt "force force-with-lease force-if-includes mirror delete prune" "${a[@]}" ||
             shortflag f "${a[@]}" || shortflag d "${a[@]}" || hasarg '[+:]*' "${a[@]}"; then
            refuse "force-push or remote branch delete"; fi ;;
    reset) longopt hard "${a[@]}" && refuse "git reset --hard" ;;
    add) if longopt all "${a[@]}" || shortflag A "${a[@]}" || hasarg '.' "${a[@]}" || hasarg './' "${a[@]}" ||
            hasarg ':/' "${a[@]}" || hasarg ':/.' "${a[@]}"; then refuse "git add -A / git add ."; fi ;;
    checkout) { shortflag f "${a[@]}" || longopt force "${a[@]}"; } && refuse "git checkout -f"
              for v in "${a[@]}"; do
                case $v in --) [ "${a[${#a[@]}-1]}" != -- ] && refuse "git checkout -- <path>" ;;
                  .|./|:/) refuse "git checkout ." ;; esac
              done ;;
    switch) { shortflag f "${a[@]}" || longopt "force discard-changes" "${a[@]}"; } && refuse "git switch --discard-changes" ;;
    restore) if hasarg . "${a[@]}" || hasarg ./ "${a[@]}" || hasarg ':/' "${a[@]}" || longopt source "${a[@]}" ||
                hasarg '-s*' "${a[@]}" || shortflag s "${a[@]}"; then refuse "git restore . / --source"; fi ;;
    clean) if shortflag f "${a[@]}" || shortflag d "${a[@]}" || longopt force "${a[@]}"; then
             refuse "git clean -f / -d"; fi ;;
    branch) if shortflag D "${a[@]}" ||
               { { shortflag d "${a[@]}" || longopt delete "${a[@]}"; } && { shortflag f "${a[@]}" || longopt force "${a[@]}"; }; }; then
              refuse "git branch -D"; fi ;;
    worktree) [ "${a[0]}" = remove ] && { shortflag f "${a[@]}" || longopt force "${a[@]}"; } && refuse "git worktree remove --force" ;;
    update-ref) shortflag d "${a[@]}" && refuse "git update-ref -d" ;;
    stash) case ${a[0]} in drop|clear) refuse "git stash ${a[0]}" ;; esac ;;
  esac
}

# git -c alias.NAME=VALUE: the alias body is a git command line, or a shell command after "!".
git_alias() {
  local v=$1
  [[ "$v" == [Aa][Ll][Ii][Aa][Ss].*=* ]] || return 0
  v=${v#*=}
  if [[ "$v" == '!'* ]]; then scan_string "${v#!}"; else scan_string "git $v"; fi
}

scan_string "$cmd"
exit 0
