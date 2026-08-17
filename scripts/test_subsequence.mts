// Verify subsequence simulator output & tree shape against known answer.
import { simulate } from '../src/sim/subsequenceSimulator.ts'

const res = simulate({ arr: [1, 2, 3] })
console.log('total calls:', res.totalCalls, '(expected 15)')
console.log('max depth:', res.maxDepth, '(expected 3)')
console.log('outputs in order:')
res.outputs.forEach((o, i) => console.log(`  ${i + 1}: ${o.label}`))

const expected = ['[1, 2, 3]', '[1, 2]', '[1, 3]', '[1]', '[2, 3]', '[2]', '[3]', '[]']
const got = res.outputs.map((o) => o.label)
console.log('matches expected order:', JSON.stringify(got) === JSON.stringify(expected))
if (JSON.stringify(got) !== JSON.stringify(expected)) {
  console.log('expected:', expected)
  console.log('got     :', got)
}

const leaves = [...res.frames.values()].filter((f) => f.status === 'leaf-success').length
console.log('leaves:', leaves, '(expected 8)')

const root = res.frames.get(0)!
console.log('root children:', root.childrenCallIds.length, '(expected 2)')
const firstChild = res.frames.get(root.childrenCallIds[0])!
console.log('first child decision:', firstChild.decisionLabel, '(expected TAKE 1)')
