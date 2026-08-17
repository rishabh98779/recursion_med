import { simulate } from '../src/sim/subsetSumSimulator.ts'

const res = simulate({ arr: [1, 2, 1], target: 2 })
console.log('total calls:', res.totalCalls, '(expected 15)')
console.log('outputs (valid combos summing to 2):')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))
const expected = ['[1, 1]', '[2]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected, 'got:', got)
}
const leaves = [...res.frames.values()].filter((f) => f.status === 'leaf-success').length
console.log('success leaves:', leaves, '(expected 2)')
const failLeaves = [...res.frames.values()].filter((f) => f.status === 'leaf-fail').length
console.log('fail leaves:', failLeaves, '(expected 6)')
