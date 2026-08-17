import { simulate } from '../src/sim/combinationSum2Simulator.ts'

const res = simulate({ arr: [1, 1, 2], target: 2 })
console.log('total calls:', res.totalCalls)
console.log('success outputs:')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))
// sorted = [1,1,2], target=2 -> valid combos: [1,1] and [2] (not two [1,1]s)
const expected = ['[1, 1]', '[2]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected, 'got:', got)
}
// verify a SKIP_DUPLICATE event fired
const hasSkip = res.events.some((e) => e.type === 'SKIP_DUPLICATE')
console.log('SKIP_DUPLICATE event fired:', hasSkip)
// verify a BREAK event fired (when arr[i] > target)
const hasBreak = res.events.some((e) => e.type === 'BREAK')
console.log('BREAK event fired:', hasBreak)
