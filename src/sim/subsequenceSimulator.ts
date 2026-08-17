import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.subsequence

// Faithfully models Code 1.
// Note: arr is passed BY VALUE in the C++ (vector<int> arr), so it never changes.
// vec is passed by reference (shared mutable). We track ds per-frame in the builder.
export function simulate(input: AlgorithmInput): SimulationResult {
  const arr = input.arr
  const n = arr.length
  const b = new SimBuilder('subsequence', input)

  function rec(parentId: number | null, ds: number[], idx: number, decisionLabel: string, decisionKind: any) {
    const id = b.enterCall({
      parentCallId: parentId,
      functionName: 'subsequence',
      params: { idx, n, arr },
      locals: {},
      ds,
      decisionLabel,
      decisionKind,
      codeLine: L.fnSignature,
    })

    b.emit({
      type: 'CHECK_BASE_CASE',
      description: `CHECK idx (${idx}) >= n (${n})`,
      explanation: idx >= n
        ? `idx (${idx}) has reached n (${n}) — there are no more elements to decide on. This is a base case: the current data structure vec = [${ds.join(', ')}] is a complete subsequence and will be printed.`
        : `idx (${idx}) is still less than n (${n}), so element arr[${idx}] = ${arr[idx]} is still available to decide on. We are not at a base case yet.`,
      codeLine: L.baseIf,
    })

    if (idx >= n) {
      b.emit({
        type: 'BASE_CASE_HIT',
        description: `BASE CASE — print [${ds.join(', ')}]`,
        explanation: `Base case reached. The data structure vec = [${ds.join(', ')}] is one full subsequence. The loop prints each element, then endl moves to a new line.`,
        codeLine: L.printLoop,
      })
      b.output(ds, 'output', `[${ds.join(', ')}]`)
      b.returnFrom('leaf-success', L.baseReturn)
      return
    }

    // TAKE
    b.emit({
      type: 'PUSH',
      description: `PUSH arr[${idx}] = ${arr[idx]} → vec = [${[...ds, arr[idx]].join(', ')}]`,
      explanation: `TAKE branch: we push arr[${idx}] = ${arr[idx]} onto vec, so vec becomes [${[...ds, arr[idx]].join(', ')}]. This records the choice "include element ${arr[idx]}".`,
      codeLine: L.push,
      decision: { label: `TAKE ${arr[idx]}`, kind: 'take' },
    })
    b.setDS([...ds, arr[idx]])
    b.emit({
      type: 'RECURSE',
      description: `CALL subsequence(idx=${idx + 1}) [vec=[${[...ds, arr[idx]].join(', ')}]`,
      explanation: `We recurse with idx + 1 = ${idx + 1} to decide on the next element, carrying the updated vec that now includes ${arr[idx]}.`,
      codeLine: L.takeCall,
    })
    rec(id, [...ds, arr[idx]], idx + 1, `TAKE ${arr[idx]}`, 'take')

    // POP (backtrack)
    b.emit({
      type: 'POP',
      description: `POP → vec reverts to [${ds.join(', ')}]`,
      explanation: `Backtracking: the TAKE subtree is finished, so we pop_back() to undo the inclusion of ${arr[idx]}. vec returns to [${ds.join(', ')}]. This restores the state so we can now try the DON'T TAKE branch from the SAME state.`,
      codeLine: L.pop,
    })
    b.setDS([...ds])

    // DON'T TAKE
    b.emit({
      type: 'RECURSE',
      description: `CALL subsequence(idx=${idx + 1}) [vec=[${ds.join(', ')}] (DON'T TAKE)`,
      explanation: `DON'T TAKE branch: we do not include arr[${idx}] = ${arr[idx]}. vec stays [${ds.join(', ')}], and we move to idx + 1 = ${idx + 1} to decide on the next element.`,
      codeLine: L.skipCall,
      decision: { label: `DON'T TAKE ${arr[idx]}`, kind: 'skip' },
    })
    rec(id, [...ds], idx + 1, `DON'T TAKE ${arr[idx]}`, 'skip')

    b.returnFrom('returned')
    return
  }

  rec(null, [], 0, 'ROOT', 'root')
  return b.finish()
}

export function estimateCalls(input: AlgorithmInput): number {
  return Math.pow(2, input.arr.length + 1) - 1
}

export const subsequenceAlgorithm: AlgorithmDef = {
  id: 'subsequence',
  number: 1,
  name: 'Subsequences',
  shortName: 'Subsequences',
  tagline: 'The Take / Don\u2019t-Take tree — the foundation of recursion.',
  code: CODE.subsequence,
  codeLines: toCodeLines(CODE.subsequence),
  defaultInput: { arr: [1, 2, 3] },
  simulate,
  estimateCalls,
  concepts: ['binary recursion', 'take / don\u2019t take', 'push_back / pop_back', 'base case', 'DFS order', 'backtracking'],
}
