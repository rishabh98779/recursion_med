import { simulate } from '../src/sim/combinationSumSimulator.ts'

const res = simulate({ arr: [2, 3, 6, 7], target: 7 })
console.log('total calls:', res.totalCalls)
console.log('success outputs:')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))
// Expected order for [2,3,6,7], target=7, DFS take-first with reuse:
// TAKE 2 -> TAKE 2 -> TAKE 2 -> ind moves... classic answer: [2,2,3], [7]
const expected = ['[2, 2, 3]', '[7]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected, 'got:', got)
}
// verify reuse: there must be a frame with ind=0, target small, ds containing repeated 2
const reused = [...res.frames.values()].some((f) => f.params.ind === 0 && (f.params.target as number) < 7 && f.ds.length >= 2 && f.ds.every((x) => x === 2))
console.log('reuse frame exists (ind stays 0 with repeated 2):', reused)
