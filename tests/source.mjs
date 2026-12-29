// Optional verification against a fresh CC BY 4.0 PANGAEA text export.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const text = readFileSync(process.argv[2], 'utf8').replaceAll('\r', '')
assert(text.includes('10.1594/PANGAEA.993067') && text.includes('CC-BY-4.0'))
const lines = text.split('*/\n').at(-1).trim().split('\n')
const selected = lines.map((line) => [1, 6, 7].map((i) => line.split('\t')[i]).join('\t')).join('\n')
assert.equal(selected, readFileSync(new URL('windows.tsv', import.meta.url), 'utf8').trim())
console.log('Seven source rows match. Header and attribution checked.')
