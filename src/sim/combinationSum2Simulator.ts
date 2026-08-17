import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.combinationSum2

// Code 4: combinationSum2 — loop-based backtracking.
// Caller (combinationSum2) SORTS candidates first; we do the same.
// Base case: target == 0 → save. Loop i from ind: skip same-level dups, break if > target.
export function simulate(input: AlgorithmInput): SimulationResult {
  const arr = [...input.arr].sort((a, b) => a - b)   // sort like the C++ does
  const target0 = input.target ?? 0
  const b = new SimBuilder('combinationSum2', { ...input, arr })

  function rec(parentId: number | null, ind: number, target: number, ds: number[], decisionLabel: string, decisionKind: any) {
    const id = b.enterCall({
      parentCallId: parentId,
      functionName: 'findcombination',
      params: { ind, target, arr },
      locals: {},
      ds,
      decisionLabel,
      decisionKind,
      codeLine: L.fnSignature,
    })

    b.emit({
      type: 'CHECK_BASE_CASE',
      description: `CHECK target (${target}) == 0`,
      explanation: target === 0
        ? `target == 0: the current ds = [${ds.join(', ')}] sums exactly to the original target. Save it as a combination and return.`
        : `target (${target}) != 0; not a base case. We continue to the loop to try adding more candidates.`,
      codeLine: L.baseIf,
    })

    if (target === 0) {
      b.output(ds, 'success', `[${ds.join(', ')}]`)
      b.setOutcome(`saved: [${ds.join(', ')}]`)
      b.returnFrom('leaf-success', L.baseReturn)
      return
    }

    b.emit({
      type: 'LOOP_ITERATION',
      description: `LOOP i from ${ind} to ${arr.length - 1}`,
      explanation: `Begin the choice loop at this recursion level. At this level we will consider every candidate starting at index ${ind} (each represents a distinct "first pick" for this level), skipping duplicates and stopping early when a candidate exceeds the remaining target.`,
      codeLine: L.loop,
    })

    for (let i = ind; i < arr.length; i++) {
      // same-level duplicate skip
      if (i > ind && arr[i] === arr[i - 1]) {
        b.emit({
          type: 'SKIP_DUPLICATE',
          description: `SKIP i=${i}: arr[${i}] == arr[${i - 1}] == ${arr[i]} (same-level duplicate)`,
          explanation: `At this recursion level we already tried picking value ${arr[i]} (at index ${i - 1}). Picking the same value again at the SAME level would create an identical combination, so we skip this index to avoid duplicate results.`,
          codeLine: L.dupSkip,
          decision: { label: `SKIP DUP ${arr[i]}`, kind: 'skip-dup' },
        })
        continue
      }
      // prune
      if (arr[i] > target) {
        b.emit({
          type: 'BREAK',
          description: `BREAK: arr[${i}] = ${arr[i]} > target (${target})`,
          explanation: `Because the array is sorted, once arr[${i}] = ${arr[i]} exceeds the remaining target (${target}), every later candidate will be even larger. So we break out of the loop early — this is target pruning.`,
          codeLine: L.prune,
          decision: { label: `PRUNE (> ${target})`, kind: 'prune' },
        })
        break
      }
      // take arr[i]
      b.emit({
        type: 'PUSH',
        description: `PUSH arr[${i}] = ${arr[i]} → ds = [${[...ds, arr[i]].join(', ')}]`,
        explanation: `Pick arr[${i}] = ${arr[i]} as the choice at this recursion level. ds becomes [${[...ds, arr[i]].join(', ')}].`,
        codeLine: L.push,
        decision: { label: `CHOOSE ${arr[i]}`, kind: 'take' },
      })
      b.setDS([...ds, arr[i]])
      const newTarget = target - arr[i]
      b.emit({
        type: 'RECURSE',
        description: `CALL findcombination(i+1=${i + 1}, target=${newTarget}) [ds=[${[...ds, arr[i]].join(', ')}]`,
        explanation: `Recurse with i + 1 = ${i + 1} (this candidate is NOT reused — we move forward), and target decreases by ${arr[i]}: ${target} → ${newTarget}.`,
        codeLine: L.takeCall,
      })
      rec(id, i + 1, newTarget, [...ds, arr[i]], `CHOOSE ${arr[i]}`, 'take')

      b.emit({
        type: 'POP',
        description: `POP → ds reverts to [${ds.join(', ')}]`,
        explanation: `Backtracking: the subtree for picking ${arr[i]} is done. We pop_back() to undo the pick, then the loop continues to the next index (a different first-pick at this level).`,
        codeLine: L.pop,
      })
      b.setDS([...ds])
    }

    b.emit({
      type: 'LOOP_END',
      description: `LOOP ends at this level`,
      explanation: `All choices at this recursion level have been tried. This call returns to its caller.`,
      codeLine: L.fnSignature,
    })
    b.returnFrom('returned')
    return
  }

  rec(null, 0, target0, [], 'ROOT', 'root')
  return b.finish()
}

export function estimateCalls(input: AlgorithmInput): number {
  const t = input.target ?? 0
  const min = Math.min(...input.arr) || 1
  const k = Math.floor(t / min)
  return Math.min(200000, Math.max(2, Math.pow(2, Math.min(input.arr.length + k, 20))))
}

export const combinationSum2Algorithm: AlgorithmDef = {
  id: 'combinationSum2',
  number: 4,
  name: 'Combination Sum II',
  shortName: 'Combination Sum II',
  tagline: 'Loop-based backtracking with sorting, duplicate skipping, and pruning.',
  code: CODE.combinationSum2,
  codeLines: toCodeLines(CODE.combinationSum2),
  defaultInput: { arr: [1, 1, 2], target: 2 },
  simulate,
  estimateCalls,
  concepts: ['loop recursion', 'sort', 'same-level duplicate skip', 'target pruning', 'break', 'i + 1 (no reuse)'],
}
