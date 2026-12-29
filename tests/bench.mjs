import os from 'node:os'
import assert from 'node:assert/strict'
import { solve } from '../engine.mjs'
import { examples } from '../examples.mjs'

const seed = 605192
let state = seed
function draw(n) {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return Math.floor((n * state) / 2 ** 32)
}
function stress() {
  const records = Array.from({ length: 120 }, (_, i) => {
    const depth = i * 1.25
    const mid =
      450 + 40 * depth + (i >= 77 ? 850 : 0) + (i % 6 === 1 ? draw(2100) - 1050 : draw(51) - 25)
    return { name: 'R' + i, depth, lo: mid - 12, hi: mid + 12 }
  })
  return { records, minRate: 20, maxRate: 66, probe: 95.75, hiatus: 1500 }
}
// With equal lower and upper rates every hit constrains the same intercept
// on its side of the cut. Make 120 mutually exclusive alignment choices.
function sparse() {
  const records = Array.from({ length: 120 }, (_, i) => ({
    name: 'F' + i,
    depth: i,
    lo: 100 * i,
    hi: 100 * i + 2,
  }))
  return { records, minRate: 10, maxRate: 10, probe: 49.5, hiatus: 25 }
}
function measure(input) {
  const before = performance.now()
  const result = solve(input)
  const ms = performance.now() - before
  const { score, continuousScore, greedy, minimumJump, knots, witnesses, status } = result
  const probeRanges = knots.find((k) => k.depth === input.probe).ranges
  for (const [i, range] of probeRanges.entries()) {
    for (const [side, age] of [
      ['low', range[0]],
      ['high', range[1]],
    ]) {
      const { ages, jumpAfter, jump } = witnesses[i][side]
      const at = new Map(knots.map((k, j) => [k.depth, ages[j]]))
      assert.equal(at.get(input.probe), age)
      assert(jump >= 0 && jump <= input.hiatus)
      assert.equal(
        input.records.filter((r) => at.get(r.depth) >= r.lo && at.get(r.depth) <= r.hi).length,
        score,
      )
      for (let j = 1; j < knots.length; j++) {
        const rise = ages[j] - ages[j - 1] - (jumpAfter === j - 1 ? jump : 0)
        const d = knots[j].depth - knots[j - 1].depth
        assert(rise >= d * input.minRate && rise <= d * input.maxRate)
      }
    }
  }
  return {
    ms,
    records: input.records.length,
    score,
    continuousScore,
    greedy,
    minimumJump,
    knots: knots.length,
    intervals: knots.reduce((n, k) => n + k.ranges.length, 0),
    verifiedPaths: 2 * witnesses.length,
    ambiguous: status.filter((s) => s === 'sometimes').length,
  }
}
const bank = stress()
const mixed = measure(bank),
  separated = measure(sparse())
assert.equal(separated.score, 1)
assert.equal(separated.ambiguous, 120)
assert.equal(separated.verifiedPaths, 240)
assert.equal(solve({ ...bank, hiatus: mixed.minimumJump }).score, mixed.score)
if (mixed.minimumJump) assert(solve({ ...bank, hiatus: mixed.minimumJump - 0.25 }).score < mixed.score)
// Order sensitivity and a descending-depth online alternative. Reflection
// reverses the chronology and preserves the allowed age increments.
const [lake] = examples
const sensitivity = []
for (const maxRate of [40, 55, 70, 100, 200, 700]) {
  for (const hiatus of [0, 776.25, 776.5, 1100]) {
    const input = { ...lake, maxRate, hiatus }
    const { score, greedy, minimumJump } = solve(input)
    const reversed = solve({ ...input, records: input.records.toReversed() })
    const reflected = solve({
      ...input,
      probe: 100 - input.probe,
      records: input.records.map((r) => ({
        ...r,
        depth: 100 - r.depth,
        lo: 4000 - r.hi,
        hi: 4000 - r.lo,
      })),
    })
    assert.equal(reversed.score, score)
    assert.equal(reflected.score, score)
    assert.equal(reflected.minimumJump, minimumJump)
    sensitivity.push([maxRate, hiatus, score, minimumJump, greedy, reversed.greedy, reflected.greedy])
  }
}
const peakKiB = process.resourceUsage().maxRSS
console.log(
  JSON.stringify(
    {
      node: process.version,
      os: os.platform(),
      arch: os.arch(),
      cpu: os.cpus()[0].model,
      seed,
      mixed,
      separated,
      peakKiB,
      columns: [
        'maxRate',
        'hiatus',
        'optimum',
        'minimumJump',
        'shallowFirst',
        'reverseTies',
        'deepFirst',
      ],
      sensitivity,
    },
    null,
    2,
  ),
)
assert(mixed.ms < 5000 && separated.ms < 5000 && peakKiB < 256 * 1024)
