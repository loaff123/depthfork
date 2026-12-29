// Independent small-instance reference. Fix both the retained subset and
// the one edge allowed extra time. This leaves a chain of convex constraints.
import assert from 'node:assert/strict'
import { solve } from '../engine.mjs'
import { examples } from '../examples.mjs'

const summary = {
  seed: 0x75d329af,
  examples: 0,
  adversarial: 0,
  random: 0,
  subsets: 0,
  chains: 0,
  knots: 0,
  endpoints: 0,
  disconnectedProbes: 0,
  greedyFailures: 0,
}
let state = summary.seed
function draw(n) {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return Math.floor((n * state) / 2 ** 32)
}
function merge(intervals) {
  const union = []
  for (const [lo, hi] of intervals.sort(([a], [b]) => a - b)) {
    const prev = union.at(-1)
    // Closed intervals that touch must merge. A gap of any size stays open.
    if (prev && prev[1] >= lo) prev[1] = Math.max(prev[1], hi)
    else union.push([lo, hi])
  }
  return union
}

function reference({ minRate, maxRate, hiatus, probe, records }) {
  // Small banks only. One bit per record, including separate replicates.
  assert(records.length > 0 && records.length <= 12)
  const depths = [...new Set([probe, ...records.map((r) => r.depth)])].sort((a, b) => a - b)
  const positions = records.map((r) => depths.indexOf(r.depth))
  const lower = depths.map((d, i) => (i ? (d - depths[i - 1]) * minRate : 0))
  const upper = depths.map((d, i) => (i ? (d - depths[i - 1]) * maxRate : 0))

  // jumpEnd = 0 encodes no jump. Otherwise it identifies the deeper knot.
  function project(mask, jumpEnd) {
    summary.chains++
    const lo = depths.map(() => -Infinity)
    const hi = depths.map(() => Infinity)
    for (const [i, r] of records.entries()) {
      if (!(mask & (1 << i))) continue
      const j = positions[i]
      lo[j] = Math.max(lo[j], r.lo)
      hi[j] = Math.min(hi[j], r.hi)
      if (lo[j] > hi[j]) return null
    }
    const maxStep = (j) => upper[j] + (jumpEnd === j ? hiatus : 0)
    for (let j = 1; j < depths.length; ++j) {
      lo[j] = Math.max(lo[j], lo[j - 1] + lower[j])
      hi[j] = Math.min(hi[j], hi[j - 1] + maxStep(j))
      if (lo[j] > hi[j]) return null
    }
    // At every point of a reachable interval the left prefix exists.
    // Back-propagate the suffix constraints to keep just extendible ages.
    for (let j = depths.length - 1; j > 0; --j) {
      lo[j - 1] = Math.max(lo[j - 1], lo[j] - maxStep(j))
      hi[j - 1] = Math.min(hi[j - 1], hi[j] - lower[j])
      assert(lo[j - 1] <= hi[j - 1])
    }
    return depths.map((_, j) => [lo[j], hi[j]])
  }

  const feasible = new Set()
  let score = 0,
    continuousScore = 0
  let optimal = []
  for (let mask = 1; mask < 1 << records.length; ++mask) {
    summary.subsets++
    const size = mask.toString(2).replaceAll('0', '').length
    for (let j = 0; j < (hiatus ? depths.length : 1); ++j) {
      const projected = project(mask, j)
      if (!projected) continue
      feasible.add(mask)
      if (!j) continuousScore = Math.max(size, continuousScore)
      if (size > score) {
        score = size
        optimal = []
      }
      if (size === score) optimal.push({ mask, projected, cut: j - 1 })
    }
  }
  // A maximum-cardinality subset cannot admit an extra hit, so membership
  // determines the record's status without checking individual trajectories.
  const status = records.map((_, i) => {
    const hits = optimal.filter((p) => p.mask & (1 << i)).length
    return hits === 0 ? 'never' : hits === optimal.length ? 'always' : 'sometimes'
  })
  let greedy = 0
  let retained = 0
  for (const i of positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b] || a - b)) {
    const candidate = retained | (1 << i)
    if (feasible.has(candidate)) {
      retained = candidate
      greedy++
    }
  }
  const knots = depths.map((depth, j) => ({
    depth,
    ranges: merge(optimal.map((p) => p.projected[j])),
  }))
  // For a feasible fixed cut and subset the necessary jump equals
  // the largest deficit over retained date pairs straddling the cut.
  const cutMinimum = depths.slice(1).map(() => (continuousScore === score ? 0 : null))
  for (const { mask, cut } of optimal) {
    if (cut < 0) continue
    let jump = 0
    for (const [i, a] of records.entries())
      if (mask & (1 << i) && positions[i] <= cut) {
        for (const [j, b] of records.entries())
          if (mask & (1 << j) && positions[j] > cut) {
            jump = Math.max(jump, b.lo - a.hi - maxRate * (b.depth - a.depth))
          }
      }
    cutMinimum[cut] = Math.min(jump, cutMinimum[cut] ?? Infinity)
  }
  const minimumJump = continuousScore === score ? 0 : Math.min(...cutMinimum.filter((v) => v !== null))
  return { knots, score, greedy, status, continuousScore, minimumJump, cutMinimum }
}

function verifyPath(
  { ages, jump, jumpAfter },
  endpoint,
  { records, minRate, maxRate, hiatus, probe },
  ref,
) {
  const depths = ref.knots.map((k) => k.depth)
  assert.equal(ages.length, depths.length)
  assert(ages.every(Number.isFinite))
  assert.equal(ages[depths.indexOf(probe)], endpoint)
  assert(Number.isFinite(jump) && jump >= 0 && jump <= hiatus)
  if (jumpAfter === null) assert.equal(jump, 0)
  else assert(Number.isInteger(jumpAfter) && jumpAfter >= 0 && jumpAfter < depths.length - 1)
  for (let i = 1; i < ages.length; ++i) {
    const change = ages[i] - ages[i - 1] - (jumpAfter === i - 1 ? jump : 0)
    const dz = depths[i] - depths[i - 1]
    assert(change >= minRate * dz && change <= maxRate * dz)
  }
  const hits = records.filter((r) => {
    const age = ages[depths.indexOf(r.depth)]
    return age >= r.lo && age <= r.hi
  })
  assert.equal(hits.length, ref.score)
  summary.endpoints++
}

function check(input, kind) {
  const index = summary[kind]++
  try {
    const ref = reference(input)
    const actual = solve(structuredClone(input))
    assert.deepEqual(actual.input, input)
    for (const field of [
      'score',
      'greedy',
      'status',
      'knots',
      'continuousScore',
      'minimumJump',
      'cutMinimum',
    ])
      assert.deepEqual(actual[field], ref[field])
    const { ranges } = ref.knots.find((k) => k.depth === input.probe)
    assert.equal(actual.witnesses.length, ranges.length)
    ranges.forEach(([lo, hi], i) => {
      verifyPath(actual.witnesses[i].low, lo, input, ref)
      verifyPath(actual.witnesses[i].high, hi, input, ref)
    })
    summary.knots += ref.knots.length
    if (ranges.length > 1) summary.disconnectedProbes++
    if (ref.greedy < ref.score) summary.greedyFailures++
    return ref
  } catch (e) {
    console.error(JSON.stringify({ seed: summary.seed, kind, index, input }))
    throw e
  }
}

function bank(minRate, maxRate, hiatus, probe, rows) {
  return {
    minRate,
    maxRate,
    hiatus,
    probe,
    records: rows.map(([depth, lo, hi], i) => ({ name: 'R' + i, depth, lo, hi })),
  }
}

assert(examples.length >= 2)
for (const input of examples) check(input, 'examples')
check({ ...examples[0], hiatus: 0 }, 'adversarial')
const contact = check(
  bank(0, 0, 0, 1, [
    [1, -5, 0],
    [1, 0, 3],
    [1, 1, 2],
  ]),
  'adversarial',
)
assert.deepEqual(contact.knots[0].ranges, [
  [0, 0],
  [1, 2],
])
assert.deepEqual(contact.status, ['sometimes', 'always', 'sometimes'])
const split = check(
  bank(1, 1, 4, 0.25, [
    [0, 0, 0],
    [1, 5, 5],
  ]),
  'adversarial',
)
assert.deepEqual(split.knots[1].ranges, [
  [0.25, 0.25],
  [4.25, 4.25],
])
const trap = check(
  bank(0, 1, 0, 1, [
    [2, 4, 5],
    [0, 20, 25],
    [1, 4, 6],
  ]),
  'adversarial',
)
assert.equal(trap.greedy, 1)
assert.equal(trap.score, 2)
check(
  bank(0, 1000, 100000, 9999.75, [
    [0, -10000, -9999],
    [10000, 1000000, 1000000],
  ]),
  'adversarial',
)
check(
  bank(0, 0, 15, 1, [
    [0, 0, 0],
    [1, 3, 3],
    [2, 6, 6],
  ]),
  'adversarial',
)
check(bank(4, 9, 10, 1.5, [[1.5, -2, 0]]), 'adversarial')

for (let i = 0; i < 360; ++i) {
  const n = 1 + draw(8)
  const minRate = i % 7 === 0 ? 0 : draw(8)
  const maxRate = minRate + (i % 5 === 0 ? 0 : draw(10))
  const hiatus = i % 4 === 0 ? 0 : draw(25)
  const rows = Array.from({ length: n }, () => {
    const depth = draw(i % 6 === 0 ? 3 : 25) / 4
    const lo = Math.floor(depth * minRate) + draw(40) - 15
    return [depth, lo, lo + (i % 9 === 0 ? 0 : draw(14))]
  })
  const depths = rows.map(([z]) => z)
  const min = Math.min(...depths)
  const probe = i % 3 ? min + draw(4 * (Math.max(...depths) - min) + 1) / 4 : depths[draw(n)]
  check(bank(minRate, maxRate, hiatus, probe, rows), 'random')
}
assert(summary.disconnectedProbes > 1 && summary.greedyFailures > 1)
console.log(JSON.stringify(summary))
