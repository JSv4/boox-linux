#!/bin/sh
# Runs every test in throwaway folders. No monitor needed. Shows a test's output only if it fails.
cd "$(dirname "$0")/.." || exit 1
failed=0
for t in boox tune theme browser; do
    if out=$(/usr/bin/python3 -B -W ignore "tests/test_$t.py" "$PWD/boox" "$PWD/boox-eink" 2>&1); then
        echo "ok    $t"
    else
        echo "$out"
        echo "FAILED $t"
        failed=1
    fi
done
exit $failed
