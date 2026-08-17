import { simulate } from '../src/sim/permutationSimulator.ts'

const res = simulate({ arr: [1, 2, 3] })
console.log('total calls:', res.totalCalls, '(expected 1 + 3 + 6 + 6 = 16)')
console.log('permutations in order:')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))
const expected = ['[1, 2, 3]', '[1, 3, 2]', '[2, 1, 3]', '[2, 3, 1]', '[3, 2, 1]', '[3, 1, 2]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected, 'got:', got)
}
const leaves = [...res.frames.values()].filter((f) => f.status === 'leaf-success').length
console.log('leaves:', leaves, '(expected 6 = 3!)')
// every SWAP event has a matching SWAP_BACK (counts equal)
const swaps = res.events.filter((e) => e.type === 'SWAP').length
const swapBacks = res.events.filter((e) => e.type === 'SWAP_BACK').length
console.log('swaps:', swaps, 'swapBacks:', swapBacks, 'balanced:', swaps === swapBacks)
