import { SimBuilder } from './builder.ts'
import { CODE, LINES } from './code.ts'
import { toCodeLines } from './types.ts'
import type { AlgorithmInput, AlgorithmDef, SimulationResult } from './types.ts'

const L = LINES.subsetSum

// Code 2: same Take/Don't-Take tree, but each frame also carries running sum s.
export function simulate(input: AlgorithmInput): SimulationResult {
  const arr = input.arr
  const n = arr.length
  const sum = input.target ?? 0
  const b = new SimBuilder('subsetSum', input)

  function rec(parentId: number | null, ds: number[], ind: number, s: number, decisionLabel: string, decisionKind: any) {
    const id = b.enterCall({
      parentCallId: parentId,
      functionName: 'printS',
      params: { ind, s, sum, n, arr },
      locals: {},
      ds,
      decisionLabel,
      decisionKind,
      codeLine: L.fnSignature,
    })

    b.emit({
      type: 'CHECK_BASE_CASE',
      description: `CHECK ind (${ind}) == n (${n})`,
      explanation: ind === n
        ? `ind (${ind}) reached n (${n}) — every element has been decided. This is a base case; we now check whether the running sum s = ${s} equals the target sum = ${sum}.`
        : `ind (${ind}) < n (${n}); element arr[${ind}] = ${arr[ind]} is undecided. Not a base case yet.`,
      codeLine: L.baseIf,
    })

    if (ind === n) {
      b.emit({
        type: 'CHECK_CONDITION',
        description: `CHECK s (${s}) == sum (${sum})`,
        explanation: s === sum
          ? `s (${s}) equals the target sum (${sum}) — this branch built a valid combination ${ds.length ? `[${ds.join(', ')}]` : '[]'} that adds up to the target. It will be printed.`
          : `s (${s}) does not equal the target sum (${sum}) — this branch does not satisfy the constraint, so nothing is printed. The call simply returns.`,
        codeLine: L.sumCheck,
      })
      if (s === sum) {
        b.emit({
          type: 'BASE_CASE_HIT',
          description: `BASE CASE — print [${ds.join(', ')}]`,
          explanation: `Base case with s == sum. Print ds = [${ds.join(', ')}].`,
          codeLine: L.printLoop,
        })
        b.output(ds, 'output', `[${ds.join(', ')}]`)
        b.returnFrom('leaf-success', L.baseReturn)
      } else {
        b.emit({
          type: 'FAILURE',
          description: `sum mismatch (s=${s} ≠ ${sum}); no output`,
          explanation: `Base case reached but the running sum does not match the target, so this leaf fails the constraint and produces no output.`,
          codeLine: L.baseReturn,
        })
        b.returnFrom('leaf-fail', L.baseReturn)
      }
      return
    }

    // TAKE: push, s += arr[ind]
    b.emit({
      type: 'PUSH',
      description: `PUSH arr[${ind}] = ${arr[ind]} → ds = [${[...ds, arr[ind]].join(', ')}]`,
      explanation: `TAKE branch: include arr[${ind}] = ${arr[ind]}. ds becomes [${[...ds, arr[ind]].join(', ')}].`,
      codeLine: L.push,
      decision: { label: `TAKE ${arr[ind]}`, kind: 'take' },
    })
    b.setDS([...ds, arr[ind]])
    const sAfter = s + arr[ind]
    b.emit({
      type: 'ADD_SUM',
      description: `s = ${s} + ${arr[ind]} = ${sAfter}`,
      explanation: `Add arr[${ind}] = ${arr[ind]} to the running sum: s goes from ${s} to ${sAfter}.`,
      codeLine: L.addSum,
    })
    b.setLocal('s', sAfter)
    b.emit({
      type: 'RECURSE',
      description: `CALL printS(ind=${ind + 1}, s=${sAfter}) [ds=[${[...ds, arr[ind]].join(', ')}]`,
      explanation: `Recurse with ind + 1 = ${ind + 1} and the updated running sum ${sAfter}, carrying the TAKE choice.`,
      codeLine: L.takeCall,
    })
    rec(id, [...ds, arr[ind]], ind + 1, sAfter, `TAKE ${arr[ind]}`, 'take')

    // backtracking: pop_back and s -= arr[ind]
    b.emit({
      type: 'POP',
      description: `POP → ds reverts to [${ds.join(', ')}]`,
      explanation: `Backtracking: the TAKE subtree finished, so we pop_back() to undo the inclusion of ${arr[ind]}.`,
      codeLine: L.pop,
    })
    b.setDS([...ds])
    b.emit({
      type: 'SUBTRACT_SUM',
      description: `s = ${sAfter} - ${arr[ind]} = ${s}`,
      explanation: `Undo the sum change: s goes back from ${sAfter} to ${s}. This is the critical step — the running sum must be restored to exactly what it was before the TAKE branch, so the DON'T TAKE branch starts from the same state.`,
      codeLine: L.subSum,
    })
    b.setLocal('s', s)

    // DON'T TAKE
    b.emit({
      type: 'RECURSE',
      description: `CALL printS(ind=${ind + 1}, s=${s}) [ds=[${ds.join(', ')}] (DON'T TAKE)`,
      explanation: `DON'T TAKE branch: exclude arr[${ind}] = ${arr[ind]}. ds stays [${ds.join(', ')}] and s stays ${s}; move to ind + 1 = ${ind + 1}.`,
      codeLine: L.skipCall,
      decision: { label: `DON'T TAKE ${arr[ind]}`, kind: 'skip' },
    })
    rec(id, [...ds], ind + 1, s, `DON'T TAKE ${arr[ind]}`, 'skip')

    b.returnFrom('returned')
    return
  }

  rec(null, [], 0, 0, 'ROOT', 'root')
  return b.finish()
}

export function estimateCalls(input: AlgorithmInput): number {
  return Math.pow(2, input.arr.length + 1) - 1
}

export const subsetSumAlgorithm: AlgorithmDef = {
  id: 'subsetSum',
  number: 2,
  name: 'Subsequence Sum (Subset Sum)',
  shortName: 'Subsequence Sum',
  tagline: 'The same Take / Don\u2019t-Take tree, now carrying a running sum.',
  code: CODE.subsetSum,
  codeLines: toCodeLines(CODE.subsetSum),
  defaultInput: { arr: [1, 2, 1], target: 2 },
  simulate,
  estimateCalls,
  concepts: ['binary recursion', 'running sum', 'state carry', 'undo the sum', 'constraint check'],
}
