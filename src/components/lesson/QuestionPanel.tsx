import { useEffect, useMemo, useState } from 'react'
import type { SimulationResult, SimSnapshot } from '../../sim/types.ts'

interface Props {
  result: SimulationResult
  snapshot: SimSnapshot | null
  eventIndex: number
}

interface Question {
  prompt: string
  context: string
  options: { text: string; correct: boolean }[]
  explanation: string
}

// Build a "what happens next?" question from the NEXT event in the simulation,
// generating plausible wrong answers based on the algorithm's actual branching.
function buildQuestion(result: SimulationResult, idx: number): Question | null {
  if (idx >= result.events.length - 1) return null
  const cur = result.events[idx]
  const next = result.events[idx + 1]
  const frame = result.frames.get(cur.callId)
  if (!frame) return null

  const algo = result.meta.algorithmId
  const dsName = algo === 'subsequence' ? 'vec' : algo === 'permute' ? 'nums' : 'ds'
  const ctx = `Current call: ${frame.functionName}(#${frame.callId}, depth ${frame.depth}). ${dsName}=[${frame.ds.join(', ')}]` +
    (frame.params.target != null ? `, target=${frame.params.target}` : '') +
    (frame.locals.s != null ? `, s=${frame.locals.s}` : '')

  const opt = (text: string, correct: boolean) => ({ text, correct })

  switch (next.type) {
    case 'PUSH': {
      const m = next.description.match(/PUSH (\S+) = (\S+)/)
      const val = m ? m[2] : '?'
      if (algo === 'combinationSum') {
        // TAKE keeps ind; wrongs: ind+1, recursion stops, target stays
        return {
          prompt: `We are about to TAKE candidate ${val}. What happens after the push?`,
          context: ctx,
          options: [
            opt(`Recurse with ind UNCHANGED and target decreased by ${val}`, true),
            opt(`Recurse with ind + 1 and target decreased by ${val}`, false),
            opt(`Recurse with ind UNCHANGED and target unchanged`, false),
            opt(`Recursion stops (base case)`, false),
          ],
          explanation: `Code 3 (Combination Sum) allows reuse: when we TAKE a candidate we keep ind the SAME so the same value can be picked again, and we decrease target by the value taken.`,
        }
      }
      return {
        prompt: `We are about to push value ${val}. What happens next?`,
        context: ctx,
        options: [
          opt(`Push ${val}, then recurse (the TAKE branch)`, true),
          opt(`Skip this value and move to the next index`, false),
          opt(`Hit the base case and return`, false),
          opt(`Swap two elements`, false),
        ],
        explanation: `This is the TAKE branch: we record the choice in ${dsName} and then recurse deeper.`,
      }
    }
    case 'POP': {
      if (algo === 'combinationSum2' || algo === 'subsetsWithDup') {
        return {
          prompt: `We just finished a subtree. What does the loop do next?`,
          context: ctx,
          options: [
            opt(`pop_back() to undo the pick, then try the NEXT index at this level`, true),
            opt(`Return immediately to the caller`, false),
            opt(`Re-take the same value (reuse)`, false),
            opt(`Break out of the loop`, false),
          ],
          explanation: `Loop-based backtracking: after a recursive call returns we pop_back() to restore ${dsName}, then the for-loop continues to the next i — a different "first pick" at this level.`,
        }
      }
      return {
        prompt: `The TAKE subtree just finished. What happens now?`,
        context: ctx,
        options: [
          opt(`pop_back() to undo the take, then run the DON'T TAKE branch`, true),
          opt(`Return to the caller without trying DON'T TAKE`, false),
          opt(`Hit the base case`, false),
          opt(`Swap elements`, false),
        ],
        explanation: `Backtracking: we undo the TAKE choice with pop_back() to restore the parent's state, THEN we run the DON'T TAKE branch from that restored state.`,
      }
    }
    case 'SUBTRACT_SUM': {
      return {
        prompt: `The TAKE subtree finished. What must we restore before DON'T TAKE?`,
        context: ctx,
        options: [
          opt(`Both ds (pop_back) AND the running sum s (subtract arr[ind])`, true),
          opt(`Only ds (pop_back)`, false),
          opt(`Only the running sum s`, false),
          opt(`Nothing — state carries over`, false),
        ],
        explanation: `Code 2 carries state in TWO places: the data structure ds AND the running sum s. Both must be undone so the DON'T TAKE branch starts from the identical parent state.`,
      }
    }
    case 'SWAP_BACK': {
      return {
        prompt: `A permutation subtree just returned. What restores the array?`,
        context: ctx,
        options: [
          opt(`Swap the same two positions back, restoring the array`, true),
          opt(`pop_back() on nums`, false),
          opt(`Sort nums`, false),
          opt(`Nothing — the array was never changed`, false),
        ],
        explanation: `Permutations share one array. Each swap(index, i) is paired with a swap(index, i) AFTER the recursion returns, so the next loop iteration starts from the same arrangement.`,
      }
    }
    case 'SKIP_DUPLICATE': {
      const m = next.description.match(/== (\S+)/)
      const v = m ? m[1] : 'the value'
      return {
        prompt: `At this loop level we already used value ${v}. What now?`,
        context: ctx,
        options: [
          opt(`Skip this index (same-level duplicate) and continue the loop`, true),
          opt(`Take it anyway`, false),
          opt(`Break the loop`, false),
          opt(`Return to caller`, false),
        ],
        explanation: `Same-level duplicate skipping: picking the same value again at the SAME loop level would create an identical result, so we 'continue' and move to the next index.`,
      }
    }
    case 'BREAK': {
      return {
        prompt: `A candidate exceeds the remaining target. What now?`,
        context: ctx,
        options: [
          opt(`break — the array is sorted so all later candidates are also too large`, true),
          opt(`continue — try the next candidate anyway`, false),
          opt(`Take it and let target go negative`, false),
          opt(`Return to caller without trying anything`, false),
        ],
        explanation: `Target pruning with a sorted array: once arr[i] > target, every later (larger) candidate will also exceed it, so we 'break' and stop the loop early.`,
      }
    }
    case 'BASE_CASE_HIT':
    case 'OUTPUT':
    case 'SUCCESS': {
      return {
        prompt: `We've reached a base case that satisfies the condition. What happens?`,
        context: ctx,
        options: [
          opt(`Save/print the current ${dsName} and return`, true),
          opt(`Recurse deeper`, false),
          opt(`Backtrack and try another value`, false),
          opt(`Swap elements`, false),
        ],
        explanation: `At a successful base case the current ${dsName}=[${frame.ds.join(', ')}] is a valid result; we record it and return.`,
      }
    }
    case 'CHECK_BASE_CASE': {
      return {
        prompt: `We just entered a call. What is checked first?`,
        context: ctx,
        options: [
          opt(`The base case condition (have we reached the end / target==0?)`, true),
          opt(`The loop`, false),
          opt(`A swap`, false),
          opt(`Nothing — we recurse immediately`, false),
        ],
        explanation: `Every recursive call begins by checking its base case. If it's hit, the call returns immediately; otherwise it proceeds to make choices.`,
      }
    }
    case 'RECURSE': {
      const isSkip = next.decision?.kind === 'skip'
      if (algo === 'combinationSum' && !isSkip) {
        const m = next.description.match(/target=(\S+)/)
        const t = m ? m[1] : '?'
        return {
          prompt: `We're about to recurse after taking a candidate. What are ind and target?`,
          context: ctx,
          options: [
            opt(`ind unchanged, target=${t}`, true),
            opt(`ind + 1, target=${t}`, false),
            opt(`ind unchanged, target unchanged`, false),
            opt(`ind + 1, target unchanged`, false),
          ],
          explanation: `Reuse rule of Code 3: TAKE keeps ind the same (so the candidate is still available) and decreases target.`,
        }
      }
      return {
        prompt: `What triggers the next recursive call?`,
        context: ctx,
        options: [
          opt(next.decision ? `The decision: ${next.decision.label}` : `A recursive call is made`, true),
          opt(`The base case`, false),
          opt(`A return`, false),
          opt(`Nothing`, false),
        ],
        explanation: `The next event is a recursive call made by the decision "${next.decision?.label ?? 'recurse'}".`,
      }
    }
    default:
      return null
  }
}

export default function QuestionPanel({ result, snapshot, eventIndex }: Props) {
  const q = useMemo(() => buildQuestion(result, eventIndex), [result, eventIndex])
  const [picked, setPicked] = useState<number | null>(null)
  const [curIdx, setCurIdx] = useState(-1)

  useEffect(() => {
    if (eventIndex !== curIdx) { setPicked(null); setCurIdx(eventIndex) }
  }, [eventIndex, curIdx])

  if (!snapshot || eventIndex < 0) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">Step the simulation, then use "What happens next?" to predict the next event before revealing it.</div>
  }
  if (!q) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">No question available at this exact step. Step forward to a decision point (push, pop, base case, duplicate skip, etc.) to get a question.</div>
  }
  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px]">
      <div className="h-title mb-2">What happens next?</div>
      <div className="text-[var(--text)] font-medium mb-2">{q.prompt}</div>
      <div className="font-mono text-[11.5px] text-[var(--text-dim)] bg-[var(--panel-2)] rounded-lg p-2 mb-3">{q.context}</div>
      <div className="space-y-2">
        {q.options.map((o, i) => {
          const showState = picked != null
          const isPicked = picked === i
          const cls = !showState ? 'border-[var(--border)] hover:bg-[var(--panel-2)]'
            : o.correct ? 'border-[var(--take)] bg-[var(--take-soft)]'
            : isPicked ? 'border-[var(--fail)] bg-[var(--fail-soft)]'
            : 'border-[var(--border)] opacity-60'
          return (
            <button
              key={i}
              disabled={showState}
              onClick={() => setPicked(i)}
              className={`w-full text-left rounded-lg border px-3 py-2 transition-colors ${cls}`}
            >
              <span className="font-mono text-[var(--text-dim)] mr-2">{String.fromCharCode(65 + i)}.</span>
              <span className="text-[var(--text)]">{o.text}</span>
              {showState && o.correct && <span className="float-right text-[var(--take)] font-semibold">✓</span>}
              {showState && isPicked && !o.correct && <span className="float-right text-[var(--fail)] font-semibold">✗</span>}
            </button>
          )
        })}
      </div>
      {picked != null && (
        <div className="mt-3 rounded-lg bg-[var(--panel-2)] border border-[var(--border)] p-3 text-[12.5px] text-[var(--text)] animate-fadeIn">
          <div className="h-title mb-1">Why</div>
          {q.explanation}
          <div className="mt-2 text-[var(--text-dim)]">Step forward (▶) to reveal the actual next event and confirm.</div>
        </div>
      )}
    </div>
  )
}
