import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { examples } from '../examples.mjs'
import { solve } from '../engine.mjs'
const [lake] = examples
const data = readFileSync(new URL('windows.tsv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((line) => line.split('\t'))
assert.equal(data.length, 7)
for (const [i, [d, a, b]] of data.entries()) {
  const { depth, lo, hi } = lake.records[i]
  assert.deepEqual([depth, lo, hi], [Number(d.replace('.', '')) / 100, 1950 - b, 1950 - a])
}
const bad = [
  (x) => (x.records = null),
  (x) => (x.records = []),
  (x) => (x.records = Array(121).fill({})),
  (x) => (x.records[0] = null),
  (x) => (x.records[0].name = x.records[1].name),
  (x) => (x.records[0].name = '  '),
  (x) => (x.records[2].depth = 37.501),
  (x) => (x.records[1].lo = 2000),
  (x) => (x.records[0].hi = NaN),
  (x) => (x.records[2].lo = '34'),
  (x) => (x.maxRate = -1),
  (x) => (x.minRate = 71),
  (x) => (x.minRate = 2.5),
  (x) => (x.probe = 80),
  (x) => (x.probe = 77.6),
  (x) => (x.hiatus = 0.01),
  (x) => (x.hiatus = 100001),
  (x) => (x.rate = 5),
  (x) => (x.records[1].note = 'unrecognised'),
]
for (const mutation of bad) {
  const input = structuredClone(lake)
  mutation(input)
  assert.throws(() => solve(input), RangeError)
}
const r = solve(lake)
assert.deepEqual([r.score, r.greedy, r.continuousScore, r.minimumJump], [6, 5, 5, 776.5])
assert.deepEqual(r.knots[4].ranges, [
  [2156.75, 2355.5],
  [3132, 3333.5],
])
assert.equal(solve({ ...lake, hiatus: 776.25 }).score, 5)
assert.equal(solve({ ...lake, hiatus: 776.5 }).score, 6)
assert.equal(solve({ ...lake, maxRate: 700, hiatus: 0 }).score, 6)
const permuted = solve({ ...lake, records: lake.records.toReversed() })
assert.equal(permuted.greedy, 6)
assert.deepEqual(permuted.knots, r.knots)
assert.deepEqual(permuted.status.toReversed(), r.status)
// Introducing an unobserved knot must not alter the measured projections.
const measured = (knots) => knots.filter((k) => lake.records.some((v) => v.depth === k.depth))
for (let probe = 20; probe <= 78; probe += 0.25) {
  const q = solve({ ...lake, probe })
  assert.deepEqual(measured(q.knots), measured(r.knots))
  assert.equal(q.minimumJump, 776.5)
  assert.equal(q.score, 6)
}
console.log(
  'CHIS19 data, 233 probe positions, order sensitivity, jump threshold and',
  bad.length,
  'invalid inputs passed',
)
