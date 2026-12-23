#!/usr/bin/env bash
# All gates of docs/testing.md in one command; last line is the verdict, exit 0 = PASS.
#
#   tools/verify.sh [--app both|editor|viewer] [--tier quick|all] [--jobs 4] [--no-build] [--games] [--ui] [--weekly]
#
# Unit tests, then builds + svelte-check (zero errors outside vendored custom/), then the game with everything in it (zoo.mjs, 15 s).
# --games adds real games: difftest with random and with guided clicks and the extras test (save/load build, build form, backpack image) vs the
# reference build, about 3 minutes. Now and then, or when the work is about compatibility; not for each change (the author's word). --jobs = games at once per suite
# (each opens two pages). Works from any worktree; logs go to the shared
# .difftest/verify/<time>-<branch>/.
# --no-build reuses the existing dist/ (only when you know it is fresh).
# --ui adds the editor's own tests: the Studio walk-through, compatibility saves (compat-save.mjs), own-engine preview (compat-play.mjs), every
# switch (options.mjs). For changes in src/lib/creator/, store/editor/ and src/lib/compat/. About 3 minutes more.
# --weekly: --games, --ui and the walk through the dialogs of ICC Plus on 27 games (creator.mjs, 17 min). Once a week, and after work on compatibility,
# loading, saving or those dialogs. Not before each push (the author's word).
set -uo pipefail

APP=both TIER=quick JOBS=4; UIJOBS=$(( $(nproc) / 3 )) BUILD=1 GAMES=0 UI=0 WALK=0 REF=baseline-2.11.4
while [ $# -gt 0 ]; do
  case "$1" in
    --app) APP=$2; shift ;;
    --tier) TIER=$2; shift ;;
    --jobs) JOBS=$2; shift ;;
    --ref) REF=$2; shift ;;
    --no-build) BUILD=0 ;;
    --games) GAMES=1 ;;
    --ui) UI=1 ;;
    --weekly) GAMES=1 UI=1 WALK=1 ;;
    -h|--help) sed -n '2,20p' "$0"; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done
case "$APP" in both) APPS="viewer editor" ;; editor|viewer) APPS=$APP ;; *) echo "bad --app" >&2; exit 2 ;; esac

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel) || exit 2
MAIN_ROOT=$(dirname "$(git -C "$ROOT" rev-parse --path-format=absolute --git-common-dir)")
WORK=${DIFFTEST_WORK:-$MAIN_ROOT/.difftest}
BRANCH=$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)
SHA=$(git -C "$ROOT" rev-parse --short HEAD)
[ -n "$(git -C "$ROOT" status --porcelain -- ICCPlus ICCPlus_Viewer core tools)" ] && SHA="$SHA+dirty"
LOGS=$WORK/verify/$(date +%Y%m%d-%H%M%S)-$BRANCH
mkdir -p "$LOGS"

source ~/.nvm/nvm.sh >/dev/null 2>&1 && nvm use 24 >/dev/null 2>&1
node -e 'process.exit(parseInt(process.versions.node) < 24 ? 1 : 0)' || { echo "VERIFY FAIL: need Node 24"; exit 1; }

T0=$(date +%s)
FAIL=() PARTS=()

# Unit tests (vitest, a few seconds): once, before the apps.
printf '%-8s %-10s ' all unit
if (cd "$ROOT" && npm test) >"$LOGS/unit.log" 2>&1; then
  u=$(grep -E '^\s+Tests\s' "$LOGS/unit.log" | tail -1 | sed 's/^ *//'); echo "ok: $u"; PARTS+=("unit ${u#Tests  }")
else echo "FAIL ($LOGS/unit.log)"; FAIL+=("unit"); fi
dir_of() { [ "$1" = editor ] && echo "$ROOT/ICCPlus" || echo "$ROOT/ICCPlus_Viewer"; }
step() { printf '%-8s %-10s ' "$1" "$2"; }

# ---- stage 1: types of both apps next to the builds (viewer first: the editor packs its zips) ----
types() { (cd "$(dir_of "$1")" && { npx svelte-check --tsconfig ./tsconfig.app.json --output machine; npx tsc -p tsconfig.node.json --noEmit; }) >"$LOGS/$1-types.log" 2>&1; }
for app in $APPS; do types "$app" & done
if [ $BUILD = 1 ]; then
  for app in $APPS; do
    step "$app" build
    # The editor without its copy for old browsers: 13 s instead of 90. --weekly and the release build all of it.
    if (cd "$(dir_of "$app")" && { [ $WALK = 1 ] || export NO_LEGACY=1; } && npm run build) >"$LOGS/$app-build.log" 2>&1; then echo ok; PARTS+=("$app build ok")
    else echo "FAIL ($LOGS/$app-build.log)"; FAIL+=("$app build"); fi
  done
fi
wait
for app in $APPS; do
  step "$app" types
  own=$(grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -vEc '"(src/lib|../core)/custom/')
  vendored=$(grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -Ec '"(src/lib|../core)/custom/')
  if ! grep -q ' COMPLETED ' "$LOGS/$app-types.log"; then echo "FAIL: svelte-check did not finish"; FAIL+=("$app types")
  elif grep -q 'error TS' "$LOGS/$app-types.log"; then echo "FAIL: vite.config.ts, as in the build on GitHub"; grep 'error TS' "$LOGS/$app-types.log" | head -3; FAIL+=("$app types of the build")
  elif [ "$own" -gt 0 ]; then
    echo "FAIL: $own errors outside vendored custom/"
    grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -vE '"(src/lib|../core)/custom/' | head -5 | cut -d' ' -f3-4 | sed 's/^/           /'
    FAIL+=("$app types $own")
  else echo "ok (vendored: $vendored)"; PARTS+=("$app types 0"); fi
done

# ---- stage 2: browser suites, verdicts in a fixed order ----
SUITES=()
suite() { # <app> <name> <command...>: runs in the background, log $LOGS/<app>-<name>.log, exit code .rc
  local app=$1 name=$2; shift 2
  [ -f "$(dir_of "$app")/dist/index.html" ] || { FAIL+=("$app $name: no dist"); return; }
  SUITES+=("$app $name")
  ( "$@" >"$LOGS/$app-$name.log" 2>&1; echo $? >"$LOGS/$app-$name.rc" ) &
}
if [ ${#FAIL[@]} -eq 0 ]; then
  [[ $APPS = *viewer* ]] && suite viewer zoo node "$ROOT/tools/difftest/zoo.mjs" --ref "$REF"
  for app in $APPS; do
    cand="$(dir_of "$app")/dist"
    if [ $GAMES = 1 ]; then
      suite "$app" random node "$ROOT/tools/difftest/difftest.mjs" run --app "$app" --ref "$REF" --cand "$cand" --tier "$TIER" --jobs "$JOBS"
      [ "$app" = viewer ] && suite "$app" guided node "$ROOT/tools/difftest/difftest.mjs" run --app "$app" --ref "$REF" --cand "$cand" --tier "$TIER" --guided --steps 30 --jobs "$JOBS"
    fi
    [ $GAMES = 1 ] && [ "$app" = viewer ] && suite "$app" extras node "$ROOT/tools/difftest/extras.mjs" run --ref "$REF" --cand "$cand" --tier "$TIER" --jobs "$JOBS"
  done
  wait
  # The editor's own suites watch dialogs and animations: they get the machine to themselves.
  if [ $UI = 1 ] && [[ $APPS = *editor* ]]; then
    cand="$ROOT/ICCPlus/dist"
    [ $WALK = 1 ] && suite editor ui node "$ROOT/tools/difftest/creator.mjs" run --ref "$REF" --cand "$cand" --tier "$TIER" --jobs "$UIJOBS"
    suite editor compat node "$ROOT/tools/difftest/compat-save.mjs" --editor "$cand" --tier "$TIER" --jobs 2
    suite editor own-play node "$ROOT/tools/difftest/compat-play.mjs" --editor "$cand" --jobs 2
    suite editor options node "$ROOT/tools/difftest/options.mjs" run --ref "$REF" --cand "$cand" --jobs 3
    suite editor studio node "$ROOT/tools/difftest/studio.mjs" "$cand"
    suite editor hostile node "$ROOT/tools/difftest/hostile.mjs" "$ROOT/ICCPlus_Viewer/dist" "$cand"
    suite editor slots node "$ROOT/tools/difftest/slots.mjs" "$ROOT/ICCPlus_Viewer/dist" "$cand"
    wait
  fi
fi
for s in "${SUITES[@]}"; do
  app=${s% *} name=${s#* } log="$LOGS/$app-$name.log"
  step "$app" "$name"
  sum=$(grep -E '^same [0-9]+, DIFF' "$log" | tail -1)
  if [ -z "$sum" ]; then echo "FAIL: did not finish ($log)"; FAIL+=("$app $name")
  elif [ "$(cat "$LOGS/$app-$name.rc")" -ne 0 ]; then
    echo "FAIL: $sum"
    grep -E '^\[[0-9]+/[0-9]+\] [X!] ' "$log" | head -5 | sed 's/^/           /'
    grep -E '^report: ' "$log" | tail -1 | sed 's/^/           /'
    FAIL+=("$app $name: ${sum%%;*}")
  else echo "ok: ${sum%%;*}"; PARTS+=("$app $name ${sum%%;*}"); fi
done

T=$(( $(date +%s) - T0 ))
DUR="$((T / 60))m$((T % 60))s"
if [ ${#FAIL[@]} -eq 0 ]; then
  V="VERIFY PASS $BRANCH@$SHA ($DUR): $(IFS=';'; echo "${PARTS[*]}")"
else
  V="VERIFY FAIL $BRANCH@$SHA ($DUR): $(IFS=';'; echo "${FAIL[*]}") – logs $LOGS"
fi
echo "$V" | tee "$LOGS/verdict.txt"
[ ${#FAIL[@]} -eq 0 ]
