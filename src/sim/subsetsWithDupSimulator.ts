import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.subsetsWithDup

// Code 5: subsetsWithDup. Every node is a valid subset (ans.push_back(ds) on entry).
// Loop i from ind, skip same-level dups, push nums[i], recurse(i+1), pop.
// Caller sorts nums first.
export function simulate(input: AlgorithmInput): SimulationResult {
  const nums = [...input.arr].sort((a, b) => a - b)
  const b = new SimBuilder('subsetsWithDup', { ...input, arr: nums })

  function rec(parentId: number | null, ind: number, ds: number[], decisionLabel: string, decisionKind: any) {
    const id = b.enterCall({
      parentCallId: parentId,
      functionName: 'findSubsets',
      params: { ind, nums },
      locals: {},
      ds,
      decisionLabel,
      decisionKind,
      codeLine: L.fnSignature,
    })

    b.emit({
      type: 'OUTPUT',
      description: `SAVE current subset [${ds.join(', ')}]`,
      explanation: `Key idea of Code 5: EVERY node is itself a valid subset, so we save the current ds = [${ds.join(', ')}] immediately on entry, before trying to add more elements.`,
      codeLine: L.save,
    })
    b.output(ds, 'success', `[${ds.join(', ')}]`)
    b.setOutcome(`saved: [${ds.join(', ')}]`)

    b.emit({
      type: 'LOOP_ITERATION',
      description: `LOOP i from ${ind} to ${nums.length - 1}`,
      explanation: `Begin the choice loop. Each iteration picks a different "next element" to append to the current subset.`,
      codeLine: L.loop,
    })

    for (let i = ind; i < nums.length; i++) {
      if (i !== ind && nums[i] === nums[i - 1]) {
        b.emit({
          type: 'SKIP_DUPLICATE',
          description: `SKIP i=${i}: nums[${i}] == nums[${i - 1}] == ${nums[i]} (same-level duplicate)`,
          explanation: `We already created a subset branch starting with value ${nums[i]} at this level (previous index). Picking the same value again at the same level would duplicate a subset, so skip it.`,
          codeLine: L.dupSkip,
          decision: { label: `SKIP DUP ${nums[i]}`, kind: 'skip-dup' },
        })
        continue
      }
      b.emit({
        type: 'PUSH',
        description: `PUSH nums[${i}] = ${nums[i]} → ds = [${[...ds, nums[i]].join(', ')}]`,
        explanation: `Append nums[${i}] = ${nums[i]} to the current subset; ds becomes [${[...ds, nums[i]].join(', ')}].`,
        codeLine: L.push,
        decision: { label: `ADD ${nums[i]}`, kind: 'take' },
      })
      b.setDS([...ds, nums[i]])
      b.emit({
        type: 'RECURSE',
        description: `CALL findSubsets(i+1=${i + 1}) [ds=[${[...ds, nums[i]].join(', ')}]`,
        explanation: `Recurse with i + 1 = ${i + 1}: we can only add elements that come AFTER index ${i}, so each element is used at most once and subsets stay in sorted order.`,
        codeLine: L.takeCall,
      })
      rec(id, i + 1, [...ds, nums[i]], `ADD ${nums[i]}`, 'take')

      b.emit({
        type: 'POP',
        description: `POP → ds reverts to [${ds.join(', ')}]`,
        explanation: `Backtracking: subsets beginning with [${[...ds, nums[i]].join(', ')}] are done. Pop_back() to restore ds = [${ds.join(', ')}] and try the next element at this level.`,
        codeLine: L.pop,
      })
      b.setDS([...ds])
    }

    b.emit({
      type: 'LOOP_END',
      description: `LOOP ends at this level`,
      explanation: `All next-elements tried at this level; this call returns to its caller.`,
      codeLine: L.fnSignature,
    })
    b.returnFrom('returned')
    return
  }

  rec(null, 0, [], 'ROOT', 'root')
  return b.finish()
}

export function estimateCalls(input: AlgorithmInput): number {
  return Math.min(200000, Math.max(2, Math.pow(2, input.arr.length)))
}

export const subsetsWithDupAlgorithm: AlgorithmDef = {
  id: 'subsetsWithDup',
  number: 5,
  name: 'Subsets II',
  shortName: 'Subsets II',
  tagline: 'Every recursion node is itself a subset — duplicate-aware generation.',
  code: CODE.subsetsWithDup,
  codeLines: toCodeLines(CODE.subsetsWithDup),
  defaultInput: { arr: [1, 2, 2] },
  simulate,
  estimateCalls,
  concepts: ['every node is a subset', 'loop recursion', 'sort', 'same-level duplicate skip', 'save on entry'],
}
