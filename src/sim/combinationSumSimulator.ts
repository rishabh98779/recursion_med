import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.combinationSum

// Code 3: combinationSum (unlimited reuse).
// TAKE: arr[ind] <= target → push, recurse(ind, target - arr[ind]); pop.
// SKIP/DON'T TAKE: recurse(ind + 1, target).
export function simulate(input: AlgorithmInput): SimulationResult {
  const arr = input.arr
  const target0 = input.target ?? 0
  const b = new SimBuilder('combinationSum', input)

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
      description: `CHECK ind (${ind}) == arr.size() (${arr.length})`,
      explanation: ind === arr.length
        ? `ind (${ind}) reached the end of the candidates array. This is a base case: we now check whether target == 0 (i.e. whether the chosen numbers add up exactly to the original target).`
        : `ind (${ind}) < ${arr.length}; candidate arr[${ind}] = ${arr[ind]} is still available.`,
      codeLine: L.baseIf,
    })

    if (ind === arr.length) {
      b.emit({
        type: 'CHECK_CONDITION',
        description: `CHECK target (${target}) == 0`,
        explanation: target === 0
          ? `target == 0: the current ds = [${ds.join(', ')}] sums exactly to the original target, so it is a valid combination and is saved.`
          : `target (${target}) != 0: the chosen numbers do not sum to the target; this leaf produces no combination. (Negative remaining target means we overshot.)`,
        codeLine: L.targetCheck,
      })
      if (target === 0) {
        b.output(ds, 'success', `[${ds.join(', ')}]`)
        b.setOutcome(`saved: [${ds.join(', ')}]`)
        b.returnFrom('leaf-success', L.baseReturn)
      } else {
        b.setOutcome(`no combination (target=${target})`)
        b.returnFrom('leaf-fail', L.baseReturn)
      }
      return
    }

    // TAKE (only if arr[ind] <= target)
    b.emit({
      type: 'CHECK_CONDITION',
      description: `CHECK arr[${ind}] (${arr[ind]}) <= target (${target})`,
      explanation: arr[ind] <= target
        ? `arr[${ind}] = ${arr[ind]} is <= target (${target}), so we are allowed to TAKE it. Crucially, because Code 3 allows reuse, the recursive call keeps ind at ${ind} (NOT ind+1).`
        : `arr[${ind}] = ${arr[ind]} > target (${target}); taking it would overshoot, so the TAKE branch is skipped entirely. We go straight to the DON'T TAKE branch.`,
      codeLine: L.canTake,
    })

    if (arr[ind] <= target) {
      b.emit({
        type: 'PUSH',
        description: `PUSH arr[${ind}] = ${arr[ind]} → ds = [${[...ds, arr[ind]].join(', ')}]`,
        explanation: `TAKE: include ${arr[ind]}. ds becomes [${[...ds, arr[ind]].join(', ')}].`,
        codeLine: L.push,
        decision: { label: `TAKE ${arr[ind]}`, kind: 'take' },
      })
      b.setDS([...ds, arr[ind]])
      const newTarget = target - arr[ind]
      b.emit({
        type: 'RECURSE',
        description: `CALL findcombination(ind=${ind}, target=${newTarget}) [ds=[${[...ds, arr[ind]].join(', ')}]`,
        explanation: `Reuse! The recursive call keeps ind at ${ind} (so the same candidate ${arr[ind]} can be taken again), but target decreases by ${arr[ind]}: ${target} → ${newTarget}.`,
        codeLine: L.takeCall,
      })
      rec(id, ind, newTarget, [...ds, arr[ind]], `TAKE ${arr[ind]}`, 'take')

      b.emit({
        type: 'POP',
        description: `POP → ds reverts to [${ds.join(', ')}]`,
        explanation: `Backtracking: the reuse subtree for ${arr[ind]} is exhausted. We pop_back() to undo the take, restoring ds to [${ds.join(', ')}] before moving on to the DON'T TAKE branch.`,
        codeLine: L.pop,
      })
      b.setDS([...ds])
    }

    // DON'T TAKE / SKIP candidate
    b.emit({
      type: 'RECURSE',
      description: `CALL findcombination(ind=${ind + 1}, target=${target}) [ds=[${ds.join(', ')}] (DON'T TAKE)`,
      explanation: `DON'T TAKE: skip candidate arr[${ind}] = ${arr[ind]} permanently. ind increases ${ind} → ${ind + 1}; target stays ${target}; ds stays [${ds.join(', ')}].`,
      codeLine: L.skipCall,
      decision: { label: `DON'T TAKE ${arr[ind]}`, kind: 'skip' },
    })
    rec(id, ind + 1, target, [...ds], `DON'T TAKE ${arr[ind]}`, 'skip')

    b.returnFrom('returned')
    return
  }

  rec(null, 0, target0, [], 'ROOT', 'root')
  return b.finish()
}

export function estimateCalls(input: AlgorithmInput): number {
  const t = input.target ?? 0
  const min = Math.min(...input.arr) || 1
  // very rough upper bound: combinations with reuse ≈ C(t/min + n, n)
  const k = Math.floor(t / min)
  return Math.min(200000, Math.max(2, Math.pow(input.arr.length + 1, Math.min(k + 1, 12))))
}

export const combinationSumAlgorithm: AlgorithmDef = {
  id: 'combinationSum',
  number: 3,
  name: 'Combination Sum',
  shortName: 'Combination Sum',
  tagline: 'Reusable choices — TAKE keeps the index, SKIP moves it forward.',
  code: CODE.combinationSum,
  codeLines: toCodeLines(CODE.combinationSum),
  defaultInput: { arr: [2, 3, 6, 7], target: 7 },
  simulate,
  estimateCalls,
  concepts: ['binary recursion', 'reuse', 'index stays on take', 'skip moves index', 'target pruning'],
}
