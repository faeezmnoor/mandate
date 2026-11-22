# Shell-command tokeniser for block-dangerous-git.sh (bash 3.2 compatible; no eval, no execution).
# sw_tokenize STRING [sub] sets:
#   TOKS   words with quotes removed; "$SW_SEP" marks a break between simple commands
#          (; & && || | newline ( ) and backticks). A heredoc becomes "$SW_HD<n>".
#   HDOCS  heredoc bodies (data unless the receiving command is a shell)
#   SUBS   $( ) and ` ` bodies found inside double quotes (scanned as commands by the caller)
# With "sub", stops at the ")" closing a $( ) and sets SW_END to its index.
SW_SEP=$'\036'; SW_HD=$'\037'

sw_flush() { [ "$have" = 1 ] && TOKS+=("$cur"); cur=""; have=0; }
sw_break() { sw_flush; TOKS+=("$SW_SEP"); }

# After "<<" at index i: read the delimiter, queue the heredoc, emit its placeholder token.
sw_hdstart() {
  local strip=0 d="" c
  [ "${s:i:1}" = "-" ] && { strip=1; i=$((i+1)); }
  while [[ "${s:i:1}" == [\ $'\t'] ]]; do i=$((i+1)); done
  while [ "$i" -lt "$n" ]; do
    c=${s:i:1}
    case $c in [\ $'\t'$'\n'\;\|\&\<\>\(\)]) break ;; \'|\"|\\) ;; *) d+=$c ;; esac
    i=$((i+1))
  done
  pend+=("$strip:$d")
  TOKS+=("$SW_HD$(( ${#HDOCS[@]} + ${#pend[@]} - 1 ))")
}

# At a newline (index i): read every queued heredoc body; leave i on the delimiter line's newline.
sw_heredocs() {
  local p d strip body line rest cmp
  for p in "${pend[@]}"; do
    strip=${p%%:*}; d=${p#*:}; body=""
    while [ "$i" -lt "$n" ]; do
      rest=${s:i+1}; line=${rest%%$'\n'*}
      i=$((i + 1 + ${#line}))
      cmp=$line; [ "$strip" = 1 ] && cmp=${cmp#"${cmp%%[!$'\t']*}"}
      [ "$cmp" = "$d" ] && break
      body+=$line$'\n'
    done
    HDOCS+=("$body")
  done
  pend=()
}

# $( at index i (inside double quotes): find its end with a nested tokeniser; record the body.
sw_dollar_paren() {
  local -a sT=("${TOKS[@]}") sH=("${HDOCS[@]}") sS=("${SUBS[@]}")
  local body=${s:i+2} end
  sw_tokenize "$body" sub; end=$SW_END
  TOKS=("${sT[@]}"); HDOCS=("${sH[@]}"); SUBS=("${sS[@]}")
  SUBS+=("${body:0:end}"); cur+="\$(${body:0:end})"; i=$((i + 2 + end + 1))
}

# Inside double quotes from index i (just past the opening quote).
sw_dq() {
  local c nx rest part
  while [ "$i" -lt "$n" ]; do
    c=${s:i:1}
    case $c in
      \") i=$((i+1)); have=1; return ;;
      \\) nx=${s:i+1:1}
          case $nx in \"|\\|\$|\`) cur+=$nx ;; $'\n') ;; *) cur+="\\$nx" ;; esac; i=$((i+2)) ;;
      \`) rest=${s:i+1}; part=${rest%%\`*}; SUBS+=("$part"); cur+="\`$part\`"; i=$((i + 2 + ${#part})) ;;
      \$) if [ "${s:i+1:1}" = "(" ]; then sw_dollar_paren; else cur+=$c; i=$((i+1)); fi ;;
      *) rest=${s:i}; part=${rest%%[\"\\\`\$]*}; cur+=$part; i=$((i + ${#part})) ;;   # a run of plain text
    esac
  done
  have=1
}

sw_tokenize() {
  local s=$1 sub=${2:-} n=${#1} i=0 c nx prev cur="" have=0 depth=0 rest part
  local -a pend=()
  TOKS=(); HDOCS=(); SUBS=(); SW_END=$n
  while [ "$i" -lt "$n" ]; do
    c=${s:i:1}
    case $c in
      \\) nx=${s:i+1:1}; [ "$nx" != $'\n' ] && { cur+=$nx; have=1; }; i=$((i+2)); continue ;;
      \') rest=${s:i+1}; part=${rest%%\'*}; cur+=$part; have=1; i=$((i + 2 + ${#part})); continue ;;
      \") i=$((i+1)); sw_dq; continue ;;
      \$) nx=${s:i+1:1}
          if [ "$nx" = "'" ]; then   # $'...' ANSI-C quoting: decode the escapes
            rest=${s:i+2}; part=${rest%%\'*}
            while [[ "$part" == *\\ && "$part" != "$rest" ]]; do part+="'${rest:${#part}+1}"; part=${part%%\'*}; done
            cur+=$(printf '%b' "$part"); have=1; i=$((i + 3 + ${#part})); continue
          elif [ "$nx" = '"' ]; then i=$((i+1)); continue; fi
          cur+=$c; have=1 ;;
      '#') if [ "$have" = 0 ]; then rest=${s:i}; part=${rest%%$'\n'*}; i=$((i + ${#part})); continue; fi
           cur+=$c ;;
      ' '|$'\t') sw_flush ;;
      $'\n') sw_break; [ "${#pend[@]}" -gt 0 ] && sw_heredocs ;;
      ';'|'|'|'`') sw_break ;;
      '(') sw_break; depth=$((depth+1)) ;;
      ')') if [ -n "$sub" ] && [ "$depth" = 0 ]; then sw_flush; SW_END=$i; return; fi
           sw_break; depth=$((depth-1)) ;;
      '&') prev=${s:i-1:1}; [ "$i" = 0 ] && prev=""
           if [[ "$prev" == [\<\>] || "${s:i+1:1}" == ">" ]]; then cur+=$c; have=1; else sw_break; fi ;;
      '<') if [ "${s:i:3}" = "<<<" ]; then sw_flush; TOKS+=("<<<"); i=$((i+3)); continue
           elif [ "${s:i:2}" = "<<" ]; then sw_flush; i=$((i+2)); sw_hdstart; continue; fi
           cur+=$c; have=1 ;;
      *) rest=${s:i}; part=${rest%%[\\\'\"\$#\ $'\t'$'\n'\;\|\`\(\)\&\<]*}
         cur+=$part; have=1; i=$((i + ${#part})); continue ;;   # a run of plain characters
    esac
    i=$((i+1))
  done
  sw_flush
}

# Argument helpers for the matchers.
# shortflag C ARGS... : a short-option cluster (-xCy) contains letter C, before any "--".
shortflag() {
  local c=$1 x; shift
  for x in "$@"; do
    [ "$x" = -- ] && return 1
    [[ "$x" =~ ^-[A-Za-z]+$ && "$x" == *"$c"* ]] && return 0
  done
  return 1
}
# longopt "NAME..." ARGS... : before any "--", some argument is --NAME or any prefix of it (git and GNU
# getopt accept an unambiguous prefix: git reset --h is --hard), with or without =VALUE.
longopt() {
  local names=$1 x o n; shift
  for x in "$@"; do
    [ "$x" = -- ] && return 1
    o=${x%%=*}
    [[ "$o" == --?* ]] || continue
    for n in $names; do [[ "--$n" == "$o"* ]] && return 0; done
  done
  return 1
}
# hasarg PATTERN ARGS... : some argument matches the glob PATTERN.
hasarg() { local p=$1 x; shift; for x in "$@"; do [[ "$x" == $p ]] && return 0; done; return 1; }

# skip_opts N-ARG-OPTS ARGS... : sets REST to ARGS with leading options dropped. An option named in the
# space-separated N-ARG-OPTS (a long one also by any prefix) takes a value: the rest of its short cluster
# (-n5, -qc CMD), the text after "=", or else the next word. OPTN/OPTV list each such option and value.
skip_opts() {
  local takes=" $1 " x o j n; shift; REST=("$@"); OPTN=(); OPTV=()
  while [ "${#REST[@]}" -gt 0 ] && [[ "${REST[0]}" == -* ]]; do
    x=${REST[0]}; REST=("${REST[@]:1}")
    [ "$x" = -- ] && return
    if [[ "$x" == --?* ]]; then
      o=${x%%=*}
      for n in $takes; do [[ "$n" == --* && "$n" == "$o"* ]] && break; n=""; done
      [ -n "$n" ] || continue
      OPTN+=("$n")
      if [[ "$x" == *=* ]]; then OPTV+=("${x#*=}"); else OPTV+=("${REST[0]}"); REST=("${REST[@]:1}"); fi
      continue
    fi
    for ((j = 1; j < ${#x}; j++)); do
      [[ "$takes" == *" -${x:j:1} "* ]] || continue
      OPTN+=("-${x:j:1}")
      if [ "$j" -lt $((${#x} - 1)) ]; then OPTV+=("${x:j+1}"); else OPTV+=("${REST[0]}"); REST=("${REST[@]:1}"); fi
      break
    done
  done
}

# wrapper_opts NAME : NAME runs the rest of its words as a command (a prefix keyword or a wrapper such
# as sudo, nice or timeout). Sets WOPTS to its options that take a value; returns 1 for any other NAME.
wrapper_opts() {
  case $1 in
    '!'|'{'|'}'|if|then|else|elif|do|while|until|time|nohup|builtin|exec|'$'|setsid|chronic|unbuffer) WOPTS="" ;;
    sudo) WOPTS="-u -g -h -p -C -D -r -t -U -T" ;;
    doas) WOPTS="-a -C -u" ;;
    xargs) WOPTS="-I -n -P -L -d -E -s -a" ;;
    nice) WOPTS="-n --adjustment" ;;
    ionice) WOPTS="-c -n -p -P -u --class --classdata --pid --pgid --uid" ;;
    stdbuf) WOPTS="-i -o -e --input --output --error" ;;
    timeout) WOPTS="-s -k --signal --kill-after" ;;                      # then a duration
    caffeinate) WOPTS="-t -w" ;;
    script) WOPTS="-c -t -T -I -O -B -E -m -o --command --log-in --log-out --log-io --log-timing
      --logging-format --echo --output-limit" ;;                          # then a log file
    watch) WOPTS="-n -q --interval --equexit" ;;                          # runs its words through sh -c
    *) return 1 ;;
  esac
}
