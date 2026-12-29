#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
mkdir -p dist
temp=$(mktemp -d dist/run.XXXXXXXX)
node tests/check.mjs
node tests/oracle.mjs
node cli.mjs > "$temp/result.json"
node cli.mjs --verify "$temp/result.json"
node --input-type=module - "$temp" <<'JS'
import fs from 'node:fs'
const dir=process.argv[2]
const r=JSON.parse(fs.readFileSync(dir+'/result.json'))
fs.writeFileSync(dir+'/input.json',JSON.stringify(r.input))
r.witnesses[0].low.ages[0]+=1000
fs.writeFileSync(dir+'/bad.json',JSON.stringify(r))
JS
node cli.mjs "$temp/input.json" > "$temp/again.json"
cmp "$temp/result.json" "$temp/again.json"
if node cli.mjs --verify "$temp/bad.json" 2>"$temp/error"; then exit 1; fi
grep 'Report differs' "$temp/error"
if [ "${BENCH:-0}" = 1 ];then node tests/bench.mjs;fi
if [ "${BROWSER:-0}" = 1 ];then
 sh build.sh "$temp/depthfork"
 export CAPTURE=${CAPTURE:-dist/screens}
 STATIC_ROOT="$temp/depthfork" node tests/browser.mjs
 for f in "$CAPTURE"/*.json;do node cli.mjs --verify "$f";done
fi
