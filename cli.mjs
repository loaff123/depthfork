import { readFileSync, statSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import { solve } from './engine.mjs'
import { examples } from './examples.mjs'
function read(file) {
  const stat = statSync(file)
  if (!stat.isFile() || stat.size > 8388608) throw Error('Expected a regular JSON file up to 8 MiB')
  return JSON.parse(readFileSync(file, 'utf8'))
}
try {
  const args = process.argv.slice(2)
  if (args.length === 2 && args[0] === '--verify') {
    const report = read(args[1])
    if (!isDeepStrictEqual(solve(report.input), report)) throw Error('Report differs from recomputation')
    console.log('Verified all ' + report.knots.length + ' knots.')
  } else if (!args.length || (args.length === 1 && !args[0].startsWith('--'))) {
    console.log(JSON.stringify(solve(args.length ? read(args[0]) : examples[0]), null, 2))
  } else throw Error('Usage: node cli.mjs [input.json] | --verify report.json')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
