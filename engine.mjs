function check(ok, msg) {
  if (!ok) throw new RangeError(msg)
}
function shape(x, keys, label) {
  check(
    x &&
      typeof x === 'object' &&
      !Array.isArray(x) &&
      keys.every((k) => Object.hasOwn(x, k)) &&
      Object.keys(x).length === keys.length,
    label + ' • ' + keys.join(', '),
  )
}
function number(x, lo, hi, key, m = 1) {
  check(
    typeof x === 'number' && Number.isInteger(x * m) && x >= lo && x <= hi,
    key + ' • ' + lo + ' … ' + hi + ' (step ' + 1 / m + ')',
  )
}
function validate(input) {
  shape(input, ['minRate', 'maxRate', 'hiatus', 'probe', 'records'], 'input')
  const { minRate, maxRate, hiatus, probe, records } = input
  number(minRate, 0, 1000, 'minRate')
  number(maxRate, minRate, 1000, 'maxRate')
  number(hiatus, 0, 100000, 'hiatus', 4)
  check(Array.isArray(records), 'records []')
  number(records.length, 1, 120, 'records.length')
  const names = new Set()
  for (const [i, r] of records.entries()) {
    const key = 'records[' + i + ']'
    shape(r, ['name', 'depth', 'lo', 'hi'], key)
    check(
      typeof r.name === 'string' &&
        r.name.trim() === r.name &&
        r.name.length >= 1 &&
        r.name.length <= 40 &&
        !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(r.name) &&
        !names.has(r.name),
      key + ' • unique name (1–40)',
    )
    names.add(r.name)
    number(r.depth, 0, 10000, key + '.depth', 4)
    number(r.lo, -10000, 1000000, key + '.lo')
    number(r.hi, r.lo, 1000000, key + '.hi')
  }
  const ds = records.map((r) => r.depth)
  number(probe, Math.min(...ds), Math.max(...ds), 'probe', 4)
}

// Closed intervals. Touching intervals merge but singletons survive.
const all = [[-Infinity, Infinity]]
function merge(ranges) {
  const out = []
  for (const [a, b] of ranges.sort((x, y) => x[0] - y[0])) {
    const end = out.at(-1)
    if (end && end[1] >= a) end[1] = Math.max(end[1], b)
    else out.push([a, b])
  }
  return out
}
function meet(a, b) {
  const out = []
  let i = 0,
    j = 0
  while (i < a.length && j < b.length) {
    const l = Math.max(a[i][0], b[j][0]),
      r = Math.min(a[i][1], b[j][1])
    if (l <= r) out.push([l, r])
    if (a[i][1] < b[j][1]) i++
    else j++
  }
  return out
}
const inside = (ranges, x) => ranges.some(([a, b]) => a <= x && x <= b)
const windowOf = (r) => [[r.lo, r.hi]]
function bounds(input, delta, allow) {
  const a = delta * input.minRate,
    b = delta * input.maxRate + Math.sign(delta) * allow * input.hiatus
  return [Math.min(a, b), Math.max(a, b)]
}
function shift(ranges, [min, max]) {
  return ranges.map(([a, b]) => [a + min, b + max])
}
// state[j][k] contains all ages attainable with at most j jumps and
// at least k agreements. Allow the jump now or reserve it for another edge.
const start = () => [[all], [all]]
function transfer(input, state, delta) {
  const plain = bounds(input, delta, 0),
    jump = bounds(input, delta, 1)
  const zero = state[0].map((r) => merge(shift(r, plain)))
  const one = state[1].map((r, k) => merge([...shift(r, plain), ...shift(state[0][k] ?? [], jump)]))
  return [zero, one]
}
function observe(levels, r) {
  const next = [all]
  for (let k = 1; k <= levels.length; k++) {
    const union = merge([...(levels[k] ?? []), ...meet(levels[k - 1], windowOf(r))])
    if (!union.length) break
    next.push(union)
  }
  return next
}
function pass(input, nodes, order) {
  const states = [],
    incoming = []
  let prev = null,
    state = start()
  for (const i of order) {
    const { depth, rows } = nodes[i]
    if (prev !== null) state = transfer(input, state, depth - prev)
    incoming[i] = state
    for (const r of rows) state = state.map((levels) => observe(levels, r))
    states[i] = state
    prev = depth
  }
  return { states, incoming }
}
// Each split assigns the one available jump to one side. Count the local
// observations once, on the left. Both messages refer to the same depth.
function splits(left, right, score) {
  const pieces = []
  for (const j of [0, 1]) {
    for (let k = Math.max(0, score + 1 - right[1 - j].length); k <= score && k < left[j].length; k++) {
      const ranges = meet(left[j][k], right[1 - j][score - k])
      if (ranges.length) pieces.push({ j, k, ranges })
    }
  }
  return pieces
}
function witness(input, nodes, left, right, index, parts, score, x) {
  const { j, k } = parts.find((p) => inside(p.ranges, x))
  const path = { ages: Array(nodes.length), jumpAfter: null, jump: 0 }
  path.ages[index] = x
  function trace(step, states, count, allow) {
    let i = index
    while (nodes[i + step]) {
      const next = i + step,
        delta = nodes[next].depth - nodes[i].depth
      const a = path.ages[i]
      // Prefer an ordinary step. The adjacent inclusive message guarantees
      // a completion for any point selected from this intersection.
      let found = false
      for (let spend = 0; spend <= allow; spend++) {
        const possible = states[next][allow - spend][count] ?? []
        const [l, h] = bounds(input, delta, spend)
        const options = meet(possible, [[a + l, a + h]])
        if (!options.length) continue
        const y = options[0][0]
        path.ages[next] = y
        if (spend) {
          path.jumpAfter = Math.min(i, next)
          path.jump = Math.abs(y - a) - Math.abs(delta) * input.maxRate
        }
        allow -= spend
        count -= nodes[next].rows.filter((r) => r.lo <= y && y <= r.hi).length
        found = true
        break
      }
      if (!found) throw Error('No completion for endpoint')
      i = next
    }
    if (count !== 0) throw Error('Endpoint count disagreement')
  }
  const local = nodes[index].rows.filter((r) => r.lo <= x && x <= r.hi).length
  trace(-1, left.states, k - local, j)
  trace(1, right.states, score - k, 1 - j)
  return path
}

// Online baseline. Retain a window whenever all earlier commitments can
// still be met. Propagate both jump budgets even across rejected dates.
function greedy(input, nodes) {
  let ranges = [all, all],
    last = null,
    count = 0
  for (const { depth, rows } of nodes) {
    if (last !== null)
      ranges = transfer(
        input,
        ranges.map((r) => [r]),
        depth - last,
      ).map((s) => s[0])
    for (const r of rows) {
      const keep = ranges.map((s) => meet(s, windowOf(r)))
      if (keep[1].length) {
        ranges = keep
        count++
      }
    }
    last = depth
  }
  return count
}
// If the only jump is on this edge, both outer chains are continuous.
// Carry the left ages across the edge normally. They can then translate
// to the right by any nonnegative jump up to the cap. Find the smallest
// one-sided separation, never the absolute distance.
function cutThreshold(input, delta, left, right, score) {
  const drift = bounds(input, delta, 0)
  let best = Infinity
  for (let k = Math.max(0, score + 1 - right.length); k <= score && k < left.length; k++) {
    const target = right[score - k]
    let j = 0
    for (const [a, b] of shift(left[k], drift)) {
      while (j < target.length && target[j][1] < a) j++
      if (j === target.length) break
      best = Math.min(best, Math.max(0, target[j][0] - b))
    }
  }
  return best <= input.hiatus ? best : null
}

export function solve(input) {
  validate(input)
  const nodes = [...new Set([...input.records.map((r) => r.depth), input.probe])]
    .sort((a, b) => a - b)
    .map((depth) => ({ depth, rows: input.records.filter((r) => r.depth === depth) }))
  const order = nodes.map((_, i) => i)
  const left = pass(input, nodes, order),
    right = pass(input, nodes, order.toReversed())
  const score = left.states.at(-1)[1].length - 1
  const parts = order.map((i) => splits(left.states[i], right.incoming[i], score))
  const knots = nodes.map(({ depth }, i) => ({
    depth,
    ranges: merge(parts[i].flatMap((p) => p.ranges)),
  }))
  const status = input.records.map((r) => {
    const { ranges } = knots.find((k) => k.depth === r.depth)
    if (!meet(ranges, windowOf(r)).length) return 'never'
    return ranges.every(([a, b]) => r.lo <= a && b <= r.hi) ? 'always' : 'sometimes'
  })
  const index = knots.findIndex((k) => k.depth === input.probe)
  const at = (x) => witness(input, nodes, left, right, index, parts[index], score, x)
  const witnesses = knots[index].ranges.map(([a, b]) => ({ low: at(a), high: at(b) }))
  const continuousScore = left.states.at(-1)[0].length - 1
  const cutMinimum = nodes
    .slice(1)
    .map((node, i) =>
      cutThreshold(input, node.depth - nodes[i].depth, left.states[i][0], right.states[i + 1][0], score),
    )
  const minimumJump = continuousScore === score ? 0 : Math.min(...cutMinimum.filter((v) => v !== null))
  if (!Number.isFinite(minimumJump)) throw Error('Missing jump threshold')
  return {
    input: structuredClone(input),
    score,
    continuousScore,
    minimumJump,
    cutMinimum,
    greedy: greedy(input, nodes),
    status,
    knots,
    witnesses,
  }
}
