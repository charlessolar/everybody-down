#!/bin/sh
# tests/run.sh [SEEDS] [NAMES] [DAYS]: tests/sweep.ts, one process per day, all at once. MODE=tune or why prints those instead.
S=${1:-60}; N=${2:-good,brandnew,lazy,always,never,stay,badly,nodig,nomob,noguard}; D=${3:-1,2,3,4,5,6,7,8,9}
T=$(mktemp -d); L=$(echo $D | tr , ' ')
for d in $L; do case "${MODE:-sweep}" in
  sweep) npx vite-node tests/sweep.ts $S $N $d > $T/$d & ;;
  tune) npx vite-node tests/tune.ts $d $S $N > $T/$d & ;;
  why) for n in $(echo $N | tr , ' '); do (echo "== day $d $n"; npx vite-node tests/why.ts $d $n $S | head -7) > $T/$d$n & done ;;
esac; done; wait
if [ "${MODE:-sweep}" = sweep ]; then paste $(for d in $L; do echo $T/$d; done) | sed 's/\t[a-z0-9]* */ /g'; else cat $T/*; fi
