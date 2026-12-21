#!/usr/bin/env bash
# All gates of docs/testing.md in one command; last line is the verdict, exit 0 = PASS.
#
#   tools/verify.sh [--app both|editor|viewer] [--tier quick|all] [--jobs 4] [--no-build] [--no-difftest] [--no-extras] [--ui]
#
# Unit tests first (npm test, vitest). Per app: npm run build -> svelte-check (zero errors outside vendored custom/ in src/lib or core) -> difftest vs
# baseline-2.11.4. Works from any worktree; logs go to the shared .difftest/verify/<time>-<branch>/.
# --no-build reuses the existing dist/ (only when you know it is fresh).
# Viewer also runs the extras test (save/load build, build form, backpack image; ~3 min), --no-extras skips it.
# --ui adds the creator UI test (editor only, ~14 min on quick): required for changes in src/lib/creator/.
set -uo pipefail

APP=both TIER=quick JOBS=4 BUILD=1 DIFFTEST=1 EXTRAS=1 UI=0 REF=baseline-2.11.4
while [ $# -gt 0 ]; do
  case "$1" in
    --app) APP=$2; shift ;;
    --tier) TIER=$2; shift ;;
    --jobs) JOBS=$2; shift ;;
    --ref) REF=$2; shift ;;
    --no-build) BUILD=0 ;;
    --no-difftest) DIFFTEST=0 ;;
    --ui) UI=1 ;;
    --no-extras) EXTRAS=0 ;;
    -h|--help) sed -n '2,10p' "$0"; exit 0 ;;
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

for app in $APPS; do
  d=$(dir_of "$app")
  if [ $BUILD = 1 ]; then
    step "$app" build
    if (cd "$d" && npm run build) >"$LOGS/$app-build.log" 2>&1; then echo ok; PARTS+=("$app build ok")
    else echo "FAIL ($LOGS/$app-build.log)"; FAIL+=("$app build"); continue; fi
  fi

  step "$app" types
  (cd "$d" && npx svelte-check --tsconfig ./tsconfig.app.json --output machine) >"$LOGS/$app-types.log" 2>&1
  own=$(grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -vEc '"(src/lib|../core)/custom/')
  vendored=$(grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -Ec '"(src/lib|../core)/custom/')
  if ! grep -q ' COMPLETED ' "$LOGS/$app-types.log"; then echo "FAIL: svelte-check did not finish"; FAIL+=("$app types")
  elif [ "$own" -gt 0 ]; then
    echo "FAIL: $own errors outside vendored custom/"
    grep -E '^[0-9]+ ERROR ' "$LOGS/$app-types.log" | grep -vE '"(src/lib|../core)/custom/' | head -5 | cut -d' ' -f3-4 | sed 's/^/           /'
    FAIL+=("$app types $own")
  else echo "ok (vendored: $vendored)"; PARTS+=("$app types 0"); fi

  if [ $DIFFTEST = 1 ]; then
    step "$app" difftest
    [ -f "$d/dist/index.html" ] || { echo "FAIL: no $d/dist"; FAIL+=("$app difftest"); continue; }
    node "$ROOT/tools/difftest/difftest.mjs" run --app "$app" --ref "$REF" --cand "$d/dist" \
      --tier "$TIER" --jobs "$JOBS" >"$LOGS/$app-difftest.log" 2>&1
    rc=$?
    sum=$(grep -E '^same [0-9]+, DIFF' "$LOGS/$app-difftest.log" | tail -1)
    rep=$(grep -E '^report: ' "$LOGS/$app-difftest.log" | tail -1 | cut -d' ' -f2)
    if [ -z "$sum" ]; then echo "FAIL: difftest did not finish ($LOGS/$app-difftest.log)"; FAIL+=("$app difftest")
    elif [ $rc -ne 0 ]; then
      echo "FAIL: $sum"
      grep -E '^\[[0-9]+/[0-9]+\] [X!] ' "$LOGS/$app-difftest.log" | head -5 | sed 's/^/           /'
      echo "           report: $rep"
      FAIL+=("$app difftest: ${sum%%;*}")
    else echo "ok: ${sum%%;*}"; PARTS+=("$app $TIER ${sum%%;*}"); fi
  fi

  if [ $EXTRAS = 1 ] && [ "$app" = viewer ]; then
    step "$app" extras
    node "$ROOT/tools/difftest/extras.mjs" run --ref "$REF" --cand "$d/dist" --tier "$TIER" \
      --jobs "$(( JOBS < 3 ? JOBS : 3 ))" >"$LOGS/$app-extras.log" 2>&1
    rc=$?
    sum=$(grep -E '^same [0-9]+, DIFF' "$LOGS/$app-extras.log" | tail -1)
    if [ -z "$sum" ]; then echo "FAIL: extras did not finish ($LOGS/$app-extras.log)"; FAIL+=("$app extras")
    elif [ $rc -ne 0 ]; then
      echo "FAIL: $sum"
      grep -E '^\[[0-9]+/[0-9]+\] [X!] ' "$LOGS/$app-extras.log" | head -5 | sed 's/^/           /'
      FAIL+=("$app extras: ${sum%%;*}")
    else echo "ok: ${sum%%;*}"; PARTS+=("$app extras ${sum%%;*}"); fi
  fi

  if [ $UI = 1 ] && [ "$app" = editor ]; then
    step "$app" ui
    node "$ROOT/tools/difftest/creator.mjs" run --ref "$REF" --cand "$d/dist" --tier "$TIER" \
      --jobs "$(( JOBS < 3 ? JOBS : 3 ))" >"$LOGS/$app-ui.log" 2>&1
    rc=$?
    sum=$(grep -E '^same [0-9]+, DIFF' "$LOGS/$app-ui.log" | tail -1)
    rep=$(grep -E '^report: ' "$LOGS/$app-ui.log" | tail -1 | cut -d' ' -f2)
    if [ -z "$sum" ]; then echo "FAIL: ui test did not finish ($LOGS/$app-ui.log)"; FAIL+=("$app ui")
    elif [ $rc -ne 0 ]; then
      echo "FAIL: $sum"
      grep -E '^\[[0-9]+/[0-9]+\] [X!] ' "$LOGS/$app-ui.log" | head -5 | sed 's/^/           /'
      echo "           report: $rep"
      FAIL+=("$app ui: ${sum%%;*}")
    else echo "ok: ${sum%%;*}"; PARTS+=("$app ui ${sum%%;*}"); fi
  fi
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
