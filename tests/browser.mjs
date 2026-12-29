import { createServer } from 'node:http'
import { readFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { examples } from '../examples.mjs'
const path = process.env.CAPTURE
mkdirSync(path, { recursive: true })
const root = process.env.STATIC_ROOT
const types = { html: 'text/html', css: 'text/css', mjs: 'text/javascript' }
const files = ['index.html', 'app.mjs', 'style.css', 'engine.mjs', 'examples.mjs']
const server = createServer((req, res) => {
  const name = req.url === '/depthfork/' ? 'index.html' : req.url.slice('/depthfork/'.length)
  if (!req.url.startsWith('/depthfork/') || !files.includes(name)) {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': types[name.split('.').at(-1)] + '; charset=utf-8' })
  res.end(readFileSync(root + '/' + name))
})
if (!process.argv[2]) await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = process.argv[2] ?? 'http://127.0.0.1:' + server.address().port + '/depthfork/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium',
})
console.log('Chromium', browser.version(), url)
try {
  for (const width of [1280, 390, 320]) {
    const mobile = width < 500
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      hasTouch: mobile,
      isMobile: mobile,
    })
    page.setDefaultTimeout(15000)
    const errors = [],
      seen = new Set()
    page.on('requestfailed', (r) => errors.push(r.url()))
    page.on('response', (r) => {
      if (r.status() >= 400 || !r.url().startsWith(url)) errors.push(r.url())
      seen.add(r.url().slice(url.length) || 'index.html')
    })
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    const el = (s) => page.locator(s)
    const txt = (s) => el(s).innerText()
    const hit = (s) => (mobile ? el(s).tap() : el(s).click())
    const snap = async (name) => {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'overflow ' + width + ' ' + name,
      )
      await page.screenshot({ path: path + '/' + width + '-' + name + '.png', fullPage: true })
    }
    const axe = async () => {
      const violations = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [v.id, v.impact, v.nodes.map((n) => n.target)]),
      )
      if (violations.length) console.log(width, JSON.stringify(violations))
      assert.deepEqual(violations, [])
    }
    const save = async (name) => {
      const [d] = await Promise.all([page.waitForEvent('download'), hit('#download')])
      const f = path + '/' + width + '-' + name + '.json'
      await d.saveAs(f)
      return JSON.parse(readFileSync(f))
    }
    await page.goto(url)
    await el('#records tr').first().waitFor()
    assert.deepEqual([...seen].sort(), [...files].sort())
    await page.reload()
    await el('#records tr').first().waitFor()
    const num = async (s) => Number((await txt(s)).replaceAll(',', ''))
    assert.equal(await el('html').getAttribute('lang'), 'en')
    assert.equal(await num('#score'), 6)
    assert.equal(await num('#greedy'), 5)
    assert.equal(await num('#age'), 2156.75)
    assert.equal(await el('#records tr').count(), 7)
    await snap('demo')
    await page.addScriptTag({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') })
    await axe()
    const demo = await save('demo')
    assert.deepEqual(demo.input, examples[0])
    await el('#island').selectOption('1')
    assert.equal(await num('#age'), 3132)
    await el('#endpoint').selectOption('high')
    assert.equal(await num('#age'), 3333.5)
    await el('#probe').focus()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await el('#depth').inputValue(), '77.25')
    await hit('#lang')
    assert.equal(await el('html').getAttribute('lang'), 'zh-CN')
    await snap('zh')
    await axe()
    await hit('#useMin')
    assert.equal(await el('#hiatus').inputValue(), '776.5')
    assert.equal(await num('#score'), 6)
    await hit('#zero')
    assert.equal(await num('#score'), 5)
    assert.equal((await save('zero')).input.hiatus, 0)
    for (const [v, n] of [
      ['776.5', 6],
      ['776.25', 5],
    ]) {
      await el('#hiatus').fill(v)
      await el('#hiatus').press('Tab')
      assert.equal(await num('#score'), n)
    }
    await el('#sample').selectOption('1')
    assert.equal(await num('#score'), 3)
    const trap = await save('trap')
    assert.deepEqual(trap.input, examples[1])
    await hit('#edit')
    await el('#json').fill('{"probe":-1}')
    await hit('#apply')
    assert(await el('#error').isVisible())
    assert.equal(await num('#score'), 3)
    await el('#json').fill(JSON.stringify(demo))
    await hit('#apply')
    assert.equal(await num('#score'), 6)
    await hit('#lang')
    await el('details summary').first().focus()
    await page.keyboard.press('Enter')
    assert(await el('#knots').isVisible())
    await snap('restored')
    await hit('#linear')
    assert(await el('#linear').isChecked())
    await hit('#linear')
    await el('#minRate').fill('71')
    await el('#minRate').press('Tab')
    assert((await el('#warning').isVisible()) && (await el('#download').isDisabled()))
    await hit('#reset')
    assert.equal(await num('#minimumJump'), 776.5)
    await hit('#edit')
    const tall = {
      minRate: 1,
      maxRate: 4,
      hiatus: 5,
      probe: 1,
      records: Array.from({ length: 32 }, (_, i) => ({
        depth: i,
        name: '<b>' + i + '</b>',
        lo: i * 3,
        hi: i * 3 + 1,
      })),
    }
    await el('#json').fill(JSON.stringify(tall))
    await hit('#apply')
    assert.equal(await num('#score'), 32)
    assert.equal(await el('#records b').count(), 0)
    await el('#plot').focus()
    assert(
      await el('#plot').evaluate((e) => {
        e.scrollTop = 0
        return (
          e.tabIndex === 0 &&
          e.scrollHeight > e.clientHeight &&
          e.firstElementChild.getBoundingClientRect().top >= e.getBoundingClientRect().top - 1
        )
      }),
    )
    await page.keyboard.press('End')
    await page.waitForFunction(() => document.querySelector('#plot').scrollTop > 0)
    assert.deepEqual(errors, [])
    console.log(
      width,
      'reload, both languages, 2 axe, islands, endpoints, threshold, probe, 3 exports, invalid input, import, keyboard, clean console',
    )
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
}
