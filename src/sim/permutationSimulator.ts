import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.permute

// Code 6: permutations via swap.
// At each `index`, try swapping nums[index] with nums[i] for i in [index, n),
// recurse(index+1), then swap back.
export function simulate(input: AlgorithmInput): SimulationResult {
  const nums0 = [...input.arr]
  const n = nums0.length
  const b = new SimBuilder('permute', input)

  function rec(parentId: number | null, index: number, nums: number[], decisionLabel: string, decisionKind: any) {
    const id = b.enterCall({
      parentCallId: parentId,
      functionName: 'recurPermute',
      params: { index, nums },
      locals: {},
      ds: nums,                       // the working array IS the state here
      decisionLabel,
      decisionKind,
      codeLine: L.fnSignature,
    })

    b.emit({
      type: 'CHECK_BASE_CASE',
      description: `CHECK index (${index}) == nums.size() (${n})`,
      explanation: index === n
        ? `index (${index}) reached n (${n}) — every position has been filled. The current arrangement nums = [${nums.join(', ')}] is a complete permutation and is saved.`
        : `index (${index}) < ${n}; position ${index} is still empty. We will choose who goes there by swapping.`,
      codeLine: L.baseIf,
    })

    if (index === n) {
      b.emit({
        type: 'SUCCESS',
        description: `SAVE permutation [${nums.join(', ')}]`,
        explanation: `All positions filled. Save the current arrangement [${nums.join(', ')}] as a permutation.`,
        codeLine: L.baseSave,
      })
      b.output(nums, 'success', `[${nums.join(', ')}]`)
      b.setOutcome(`permutation: [${nums.join(', ')}]`)
      b.returnFrom('leaf-success', L.baseReturn)
      return
    }

    b.emit({
      type: 'LOOP_ITERATION',
      description: `LOOP i from ${index} to ${n - 1} (fill position ${index})`,
      explanation: `We are filling position ${index}. For every i from ${index} to ${n - 1}, we swap nums[index] ↔ nums[i], which places candidate nums[i] into position ${index}.`,
      codeLine: L.loop,
    })

    for (let i = index; i < n; i++) {
      const a = nums[index], c = nums[i]
      b.emit({
        type: 'SWAP',
        description: `SWAP(${index},${i}): [${nums.join(', ')}] → [${swapStr(nums, index, i)}]`,
        explanation: `Swap nums[${index}] (${a}) with nums[${i}] (${c}). This places ${c} into position ${index}. The array becomes [${swapStr(nums, index, i)}].`,
        codeLine: L.swap,
        decision: { label: `SWAP(${index},${i})`, kind: 'swap' },
      })
      const swapped = swapCopy(nums, index, i)
      b.setDS(swapped)
      b.emit({
        type: 'RECURSE',
        description: `CALL recurPermute(index+1=${index + 1}) [nums=[${swapped.join(', ')}]`,
        explanation: `Recurse to fill the next position (${index + 1}), carrying the swapped array.`,
        codeLine: L.recurse,
      })
      rec(id, index + 1, swapped, `SWAP(${index},${i})`, 'swap')

      // swap back
      b.emit({
        type: 'SWAP_BACK',
        description: `SWAP-BACK(${index},${i}): [${swapped.join(', ')}] → [${nums.join(', ')}]`,
        explanation: `Backtracking: undo the swap to restore the array to [${nums.join(', ')}] before trying the next i. This is the permutation analogue of pop_back() — we restore the exact prior state so the next candidate can be placed into position ${index}.`,
        codeLine: L.swapBack,
      })
      b.setDS(nums)
    }

    b.emit({
      type: 'LOOP_END',
      description: `LOOP ends for position ${index}`,
      explanation: `All candidates for position ${index} have been tried. Return to the caller.`,
      codeLine: L.fnSignature,
    })
    b.returnFrom('returned')
    return
  }

  rec(null, 0, nums0, 'ROOT', 'root')
  return b.finish()
}

function swapCopy(arr: number[], i: number, j: number): number[] {
  const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c
}
function swapStr(arr: number[], i: number, j: number): string {
  return swapCopy(arr, i, j).join(', ')
}

export function estimateCalls(input: AlgorithmInput): number {
  let s = 0
  for (let k = 1; k <= input.arr.length; k++) s += factorial(k)
  return Math.min(200000, Math.max(2, s))
}
function factorial(k: number): number { return k <= 1 ? 1 : k * factorial(k - 1) }

export const permuteAlgorithm: AlgorithmDef = {
  id: 'permute',
  number: 6,
  name: 'Permutations',
  shortName: 'Permutations',
  tagline: 'Filling positions — swap → recurse → swap back.',
  code: CODE.permute,
  codeLines: toCodeLines(CODE.permute),
  defaultInput: { arr: [1, 2, 3] },
  simulate,
  estimateCalls,
  concepts: ['position filling', 'swap', 'swap-back backtracking', 'in-place state', 'n! growth'],
}
