import { simulate } from '../src/sim/subsetsWithDupSimulator.ts'

const res = simulate({ arr: [1, 2, 2] })
console.log('total calls:', res.totalCalls)
console.log('subsets in order:')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))
// sorted [1,2,2] -> subsets (dedup): [],[1],[1,2],[1,2,2],[2],[2,2]
const expected = ['[]', '[1]', '[1, 2]', '[1, 2, 2]', '[2]', '[2, 2]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected, 'got:', got)
}
const hasSkip = res.events.some((e) => e.type === 'SKIP_DUPLICATE')
console.log('SKIP_DUPLICATE fired:', hasSkip)
