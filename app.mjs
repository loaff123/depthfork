import { solve } from './engine.mjs'
import { examples } from './examples.mjs'
const $ = (id) => document.getElementById(id)
const labels = {
  edit: ['Edit data', '编辑数据'],
  export: ['Export JSON', '导出 JSON'],
  kicker: ['Sediment core  /  Age–depth analysis', '沉积岩芯  /  年龄与深度分析'],
  title: ['How old could this layer be?', '这一层沉积物可能有多老？'],
  intro: [
    'Explore every possible age consistent with the most dating records. The windows are hard limits. Rates and hiatuses are hypothetical.',
    '探索与最多测年记录一致的所有可能年龄。测年区间视为硬约束，沉积耗时与间断均为假设。',
  ],
  sample: ['Core', '岩芯'],
  lake: ['Chisholm Lake · CHIS19', '奇泽姆湖 · CHIS19'],
  test: ['Four layers · Synthetic', '四层示例 · 模拟'],
  custom: ['Custom data', '自定义数据'],
  probe: ['Probe depth', '探测深度'],
  interval: ['Interval', '可行区间'],
  edge: ['Endpoint', '端点'],
  low: ['Younger', '较年轻'],
  high: ['Older', '较古老'],
  attainable: ['Selected age', '所选年龄'],
  bp: ['yr BP', '年前（BP）'],
  choose: [
    'Select an interval to trace one possible history. Gaps are excluded. Choices at different depths depend on one another.',
    '选择区间，查看一条可能的年代路径。区间之间的空隙表示无法达到的年龄。各深度的可行年龄不能任意组合。',
  ],
  chart: ['Age by depth', '年龄与深度'],
  agrees: ['Max. matches', '最多符合'],
  greedy: ['Greedy', '贪心法'],
  support: ['Possible ages', '可行年龄'],
  trace: ['One history', '一条年代路径'],
  break: ['Age jump', '年龄跳跃'],
  linear: ['Scale by depth', '按深度等比例显示'],
  settings: ['Assumptions', '模型假设'],
  reset: ['Reset', '重置'],
  min: ['Min. yr/cm', '最少 年/厘米'],
  max: ['Max. yr/cm', '最多 年/厘米'],
  hiatus: ['Maximum hiatus (years)', '最大沉积间断（年）'],
  zero: ['No hiatus', '无间断'],
  continuous: ['Matches without a hiatus', '无间断时最多符合'],
  useMin: ['Apply the shortest hiatus', '应用最短间断'],
  threshold: ['Shortest hiatus for this score (yr)', '维持此分数的最短间断（年）'],
  hypothesis: [
    'Rates measure time per centimetre of sediment. At most one hiatus is allowed in the entire core. Its drawn position within the gap is illustrative.',
    '用每厘米沉积耗时表示速率。整根岩芯至多允许一次间断，图中间断在相邻深度间的位置仅为示意。',
  ],
  dates: ['Which records agree?', '哪些测年记录相符？'],
  guide: [
    'All, some and none describe how often the window is met across all optimal histories. Select a depth to inspect it. Greedy keeps each compatible window in shallow-to-deep order.',
    '全部、部分、无表示最优路径中符合该记录的范围。选择深度可查看详情。贪心法由浅入深依次保留仍能同时满足的记录。',
  ],
  id: ['Record', '测年记录'],
  cm: ['Depth (cm)', '深度（厘米）'],
  window: ['Window (BP)', '测年区间（BP）'],
  class: ['Optimal histories', '最优路径'],
  age: ['Shown age (BP)', '图示年龄（BP）'],
  always: ['All', '全部'],
  sometimes: ['Some', '部分'],
  never: ['None', '无'],
  exact: ['All possible intervals by depth', '各深度的全部可行区间'],
  limits: [
    'Ages use 1950 minus the signed published calendar year. These intervals are not probabilities. A conflict can reflect model assumptions and does not establish that a date is wrong.',
    '以 1950 减去原始带符号的公历年份计算 BP 年龄。区间不代表概率。冲突可能由模型假设造成，不能据此断定某个测年有误。',
  ],
  source: ['CHIS19 windows adapted from', 'CHIS19 区间数据改编自'],
  license: ['License', '许可协议'],
  json: ['Core input or exported report · JSON', '输入岩芯数据或导出报告 · JSON'],
  help: [
    'Depths use quarter-centimetre steps. Window endpoints are whole years BP. Pasted reports are recomputed from input on this device.',
    '深度以 0.25 厘米为步长。年龄区间的端点为整数 BP 年。粘贴报告会在本机根据输入重新计算。',
  ],
  cancel: ['Cancel', '取消'],
  apply: ['Recalculate', '重新计算'],
  invalid: [
    'Check the assumptions. The last successful result is shown.',
    '请检查假设。当前仍显示上次计算成功的结果。',
  ],
}
let zh = false,
  sample = 0,
  base = examples[0],
  report = solve(base),
  island = 0,
  edge = 'low'
const tr = (k) => labels[k][+zh]
const el = (tag, s = '') => {
  const e = document.createElement(tag)
  e.textContent = s
  return e
}
const select = (id, choices, value) => {
  $(id).replaceChildren(...choices.map(([key, name]) => new Option(name, String(key))))
  $(id).value = value
}
const interval = ([a, b]) => (a === b ? String(a) : a + ' – ' + b)
const path = () => report.witnesses[island][edge]
const probeIndex = () => report.knots.findIndex((k) => k.depth === report.input.probe)
function localize() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  document.title = 'DepthFork · ' + tr('chart')
  $('lang').textContent = zh ? 'English' : '简体中文'
  document.querySelectorAll('[data-t]').forEach((e) => (e.textContent = tr(e.dataset.t)))
  const choices = [
    [0, tr('lake')],
    [1, tr('test')],
  ]
  if (sample === -1) choices.push([-1, tr('custom')])
  select('sample', choices, sample)
  for (const id of ['depth', 'probe']) $(id).setAttribute('aria-label', tr('probe') + ' (cm)')
  render()
}
function render() {
  const { input, knots, score, greedy, status } = report
  const p = probeIndex(),
    route = path(),
    ranges = knots[p].ranges
  $('score').textContent = score
  $('greedy').textContent = greedy
  $('continuousScore').textContent = report.continuousScore
  $('minimumJump').textContent = report.minimumJump
  document.querySelectorAll('.denom').forEach((e) => (e.textContent = ' / ' + input.records.length))
  $('age').textContent = route.ages[p]
  $('summary').textContent = input.probe + ' cm · ' + interval(ranges[island]) + ' BP'
  select(
    'island',
    ranges.map((r, i) => [i, i + 1 + ' / ' + ranges.length]),
    island,
  )
  select(
    'endpoint',
    [
      ['low', tr('low')],
      ['high', tr('high')],
    ],
    edge,
  )
  $('ranges').replaceChildren(
    ...ranges.map((r, i) => {
      const b = el('button')
      b.append(el('span', (zh ? '区间 ' : 'Range ') + (i + 1)), el('span', interval(r)))
      b.setAttribute('aria-pressed', String(island === i))
      b.onclick = () => {
        island = i
        render()
        $('ranges').children[i].focus()
      }
      return b
    }),
  )
  const gap = route.jumpAfter
  $('jump').textContent = route.jump
    ? (zh ? '间断 ' : 'Jump of ') +
      route.jump +
      (zh ? ' 年 · ' : ' yr · ') +
      knots[gap].depth +
      ' – ' +
      knots[gap + 1].depth +
      ' cm'
    : tr('zero')
  const cells = ['id', 'cm', 'window', 'class', 'age']
  $('records').replaceChildren(
    ...input.records.map((r, i) => {
      const row = el('tr'),
        k = knots.findIndex((n) => n.depth === r.depth)
      const b = el('button', r.depth + ' cm')
      b.setAttribute('aria-pressed', String(k === p))
      b.onclick = () => {
        setProbe(r.depth)
        $('depth').focus()
      }
      const badge = el('span', tr(status[i]))
      badge.className = 'badge ' + status[i]
      ;[r.name, b, interval([r.lo, r.hi]), badge, String(route.ages[k])].forEach((value, index) => {
        const td = el('td')
        td.dataset.label = tr(cells[index])
        td.append(value)
        row.append(td)
      })
      return row
    }),
  )
  $('knots').replaceChildren(
    ...knots.map((k, i) => {
      const row = el('p', k.depth + ' cm · ' + k.ranges.map(interval).join(' / ') + ' BP')
      if (report.minimumJump > 0 && report.cutMinimum[i] != null) {
        row.append(
          el(
            'strong',
            (zh ? ' · 至下一层至少间断 ' : ' · Minimum jump before next depth ') +
              report.cutMinimum[i] +
              (zh ? ' 年' : ' yr'),
          ),
        )
      }
      return row
    }),
  )
  draw()
}
function draw() {
  const svg = $('chart'),
    knots = report.knots,
    n = knots.length,
    p = probeIndex(),
    route = path(),
    linear = $('linear').checked
  const w = Math.max(238, svg.clientWidth),
    h = Math.max(
      w < 450 ? 355 : 455,
      matchMedia('(min-width:811px)').matches ? $('plot').clientHeight : 0,
      linear ? 0 : n * 50 + 70,
    )
  const left = w < 450 ? 66 : 76,
    right = w - 17,
    top = 33,
    bottom = h - 50
  let min = Infinity,
    max = -Infinity
  for (const k of knots) {
    min = Math.min(min, k.ranges[0][0])
    max = Math.max(max, k.ranges.at(-1)[1])
  }
  const step = 10 ** Math.floor(Math.log10(Math.max(1, max - min) / 3))
  min = Math.floor(min / step) * step
  max = Math.ceil(max / step) * step
  if (min === max) {
    min--
    max++
  }
  const x = (a) => left + ((right - left) * (a - min)) / (max - min)
  const y = (i) =>
    n === 1
      ? (bottom + top) / 2
      : top +
        (bottom - top) *
          (linear
            ? (knots[i].depth - knots[0].depth) / (knots.at(-1).depth - knots[0].depth)
            : i / (n - 1))
  $('scale').textContent = linear
    ? zh
      ? '深度等比例，邻近深度可能重合'
      : 'Linear depth · nearby horizons may overlap'
    : zh
      ? '各层等距排列，深度向下增加'
      : 'Evenly spaced horizons · deeper layers below'
  svg.replaceChildren()
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
  svg.style.height = h + 'px'
  svg.setAttribute(
    'aria-label',
    tr('chart') + ' · ' + $('summary').textContent + ' · ' + $('jump').textContent,
  )
  function add(tag, attrs, label = '') {
    const obj = document.createElementNS(svg.namespaceURI, tag)
    for (const [k, v] of Object.entries(attrs)) obj.setAttribute(k, v)
    obj.textContent = label
    svg.append(obj)
  }
  const line = (a, b, c, d, stroke, width = 1, extra = {}) =>
    add('line', { x1: a, y1: b, x2: c, y2: d, stroke, 'stroke-width': width, ...extra })
  const label = (x, y, s, fill = '#cee0da', anchor = 'middle') =>
    add('text', { x, y, fill, 'text-anchor': anchor, 'font-size': 12 }, s)
  const amber = '#ffbc76'
  add('rect', { x: 0, y: y(p) - 15, width: w, height: 30, rx: 6, fill: '#29504a' })
  $('plot').tabIndex = h > $('plot').clientHeight ? 0 : -1
  const maxTicks = Math.max(
    1,
    Math.floor((right - left) / (Math.max(Math.abs(min), Math.abs(max)) > 9999 ? 105 : 76)),
  )
  let ticks = maxTicks
  while (ticks > 1 && !Number.isInteger(((max - min) * 4) / ticks)) ticks--
  if (ticks === 1 && maxTicks >= 3) ticks = maxTicks
  for (let i = 0; i <= ticks; i++) {
    const a = min + (i * (max - min)) / ticks
    line(x(a), top - 15, x(a), bottom + 12, '#42645f')
    label(
      x(a),
      bottom + 28,
      Number(a.toFixed(2)),
      '#cee0da',
      i === ticks ? 'end' : i === 0 ? 'start' : 'middle',
    )
  }
  label((right + left) / 2, h - 2, tr('bp'))
  label(left - 12, 12, 'cm', '#cee0da', 'end')
  let last = -100
  for (const [i, k] of knots.entries()) {
    const yy = y(i)
    if (i === p || (yy - last > 17 && Math.abs(yy - y(p)) > 17)) {
      label(left - 12, yy + 4, k.depth, i === p ? amber : '#cee0da', 'end')
      last = yy
    }
    line(left, yy, right, yy, '#50716b', 1, { 'stroke-dasharray': '3 4' })
    for (const [lo, hi] of k.ranges) {
      if (lo === hi) add('circle', { cx: x(lo), cy: yy, r: 4, fill: '#88dfc1' })
      else line(x(lo), yy, x(hi), yy, '#88dfc1', 8)
    }
  }
  for (let i = 1; i < n; i++) {
    const a = x(route.ages[i - 1]),
      b = x(route.ages[i]),
      ya = y(i - 1),
      yb = y(i)
    if (route.jumpAfter === i - 1 && route.jump) {
      const span = (route.jump * (right - left)) / (max - min),
        u = (a + b - span) / 2,
        v = u + span,
        m = (ya + yb) / 2
      line(a, ya, u, m, amber, 2.5)
      line(v, m, b, yb, amber, 2.5)
      line(u, m, v, m, amber, 2.5, { 'stroke-dasharray': '5 4' })
      for (const q of [u, v]) line(q, m - 5, q, m + 5, amber, 2)
    } else line(a, ya, b, yb, amber, 2.5)
  }
  for (const i of [...knots.keys()].filter((i) => i !== p).concat(p))
    add('circle', {
      cx: x(route.ages[i]),
      cy: y(i),
      r: i === p ? 6 : 3.5,
      stroke: amber,
      'stroke-width': 2,
      fill: i === p ? 'white' : '#103835',
    })
}
function commit(result) {
  if (report.input.records.length !== result.input.records.length) $('plot').scrollTop = 0
  report = result
  island = 0
  edge = 'low'
  const lo = report.knots[0].depth,
    hi = report.knots.at(-1).depth
  for (const id of ['probe', 'depth']) {
    $(id).min = lo
    $(id).max = hi
    $(id).value = report.input.probe
  }
  for (const id of ['minRate', 'maxRate', 'hiatus']) $(id).value = report.input[id]
  $('start').textContent = lo + ' cm'
  $('end').textContent = hi + ' cm'
  $('warning').hidden = true
  $('useMin').disabled = false
  $('download').disabled = false
  localize()
}
function update() {
  const input = { ...report.input, probe: $('depth').valueAsNumber }
  for (const id of ['minRate', 'maxRate', 'hiatus']) input[id] = $(id).valueAsNumber
  try {
    commit(solve(input))
  } catch (err) {
    $('warning').hidden = false
    $('warning').textContent = tr('invalid') + ' ' + err.message
    $('useMin').disabled = true
    $('download').disabled = true
  }
}
function setProbe(value) {
  $('depth').value = value
  update()
}
$('lang').onclick = () => {
  zh = !zh
  localize()
}
$('sample').onchange = (e) => {
  sample = +e.target.value
  base = examples[sample]
  commit(solve(base))
}
$('reset').onclick = () => commit(solve(base))
$('probe').oninput = (e) => setProbe(e.target.value)
for (const id of ['depth', 'minRate', 'maxRate', 'hiatus']) $(id).onchange = update
$('useMin').onclick = () => {
  $('hiatus').value = report.minimumJump
  update()
}
$('zero').onclick = () => {
  $('hiatus').value = 0
  update()
}
$('island').onchange = (e) => {
  island = +e.target.value
  render()
}
$('endpoint').onchange = (e) => {
  edge = e.target.value
  render()
}
$('linear').onchange = draw
$('edit').onclick = () => {
  $('json').value = JSON.stringify(report.input, null, 2)
  $('error').hidden = true
  $('editor').showModal()
  $('json').focus()
}
$('cancel').onclick = () => $('editor').close()
$('apply').onclick = () => {
  try {
    const raw = $('json').value
    if (raw.length > 8388608) throw Error(zh ? '上限为 838 万字符' : 'Maximum 8,388,608 characters')
    const data = JSON.parse(raw)
    const result = solve(data?.witnesses && data?.input ? data.input : data)
    sample = -1
    base = result.input
    commit(result)
    $('editor').close()
  } catch (err) {
    $('error').hidden = false
    $('error').textContent = (zh ? '请检查数据。' : 'Check the data. ') + err.message.slice(0, 200)
  }
}
$('download').onclick = () => {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'depthfork-' + report.input.probe + 'cm.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
commit(report)
new ResizeObserver(draw).observe($('plot'))
