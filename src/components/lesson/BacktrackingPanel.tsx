import { useMemo } from 'react'
import type { ExecutionEvent, SimSnapshot, SimulationResult } from '../../sim/types.ts'

interface Props {
  snapshot: SimSnapshot | null
  result: SimulationResult
  algorithmId: string
}

const UNDO_TYPES = new Set(['POP', 'SUBTRACT_SUM', 'SWAP_BACK'])

export default function BacktrackingPanel({ snapshot, result, algorithmId }: Props) {
  // find the most recent undo event at or before current index
  const undo = useMemo(() => {
    if (!snapshot) return null
    for (let i = snapshot.eventIndex; i >= 0; i--) {
      const ev = result.events[i]
      if (UNDO_TYPES.has(ev.type)) return ev
    }
    return null
  }, [snapshot, result])

  if (!snapshot || snapshot.eventIndex < 0) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">Step forward to see backtracking events (pop_back, undo sum, swap-back).</div>
  }

  if (!undo) {
    return (
      <div className="p-4 text-sm text-[var(--text-dim)]">
        <div className="h-title mb-2">Backtracking</div>
        No undo event has occurred yet. When the algorithm finishes a branch it restores the previous state before trying the next one — that restoration is <b>backtracking</b>.
      </div>
    )
  }

  const dsName = algorithmId === 'subsequence' ? 'vec' : algorithmId === 'permute' ? 'nums' : 'ds'
  const frame = result.frames.get(undo.callId)!

  // Compute the "before" (pre-undo) and "after" (restored) state directly from event history.
  // We look backwards for the matching create-event (PUSH/ADD_SUM/SWAP) of this undo pair.
  const before = computeBefore(result, undo)
  const after = computeAfter(result, undo)

  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px]">
      <div className="h-title mb-2">Backtracking (state restoration)</div>
      <div className="text-[var(--text)] mb-3">{undo.explanation}</div>

      <div className="flex items-center gap-3 flex-wrap font-mono text-[12.5px]">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2">
          <div className="text-[10px] text-[var(--text-dim)] uppercase mb-1">Before (branch's state)</div>
          <div className="text-[var(--text-dim)] whitespace-pre">{before}</div>
        </div>
        <div className="text-[var(--accent)] font-semibold text-center min-w-[80px]">
          <div className="text-lg">→</div>
          <div className="text-[11px]">{undo.type === 'SUBTRACT_SUM' ? 'subtract' : undo.type === 'SWAP_BACK' ? 'swap back' : 'POP'}</div>
        </div>
        <div className="rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2">
          <div className="text-[10px] text-[var(--accent)] uppercase mb-1">After (restored)</div>
          <div className="text-[var(--text)] whitespace-pre">{after}</div>
        </div>
      </div>

      <div className="mt-3 text-[11.5px] text-[var(--text-dim)] leading-relaxed">
        {algorithmId === 'permute'
          ? 'For permutations, "undo" means swapping the same two positions back so the array is exactly as it was before this branch. Permutations share one array — each swap is reversed after its subtree returns.'
          : algorithmId === 'subsetSum'
          ? 'For subset sum we undo TWO things: pop_back() removes the element from ds AND we subtract arr[ind] from the running sum s. Both must be restored so the DON\'T TAKE branch starts from the identical state.'
          : 'Backtracking = undo the choice that created this branch, so the parent can try its next option from a clean state.'}
      </div>
    </div>
  )
}

// Find the create-event paired with this undo (the nearest preceding PUSH/ADD_SUM/SWAP for the same call & depth).
function findCreateEvent(result: SimulationResult, undo: ExecutionEvent): ExecutionEvent | null {
  for (let i = undo.id; i >= 0; i--) {
    const ev = result.events[i]
    if (ev.callId !== undo.callId) continue
    if (undo.type === 'POP' && ev.type === 'PUSH') return ev
    if (undo.type === 'SUBTRACT_SUM' && ev.type === 'ADD_SUM') return ev
    if (undo.type === 'SWAP_BACK' && ev.type === 'SWAP') return ev
  }
  return null
}

function computeBefore(result: SimulationResult, undo: ExecutionEvent): string {
  const create = findCreateEvent(result, undo)
  if (!create) return undo.description
  // "before" = the state recorded by the create event (i.e. the branch's state with the choice applied)
  const m = create.description.match(/→ (.*)$/)
  return m ? m[1] : create.description
}

function computeAfter(result: SimulationResult, undo: ExecutionEvent): string {
  // "after" = restored state, extracted from undo description's target
  const m = undo.description.match(/→ (.*)$|reverts to (.*)$/)
  if (m) return (m[1] ?? m[2] ?? undo.description).trim()
  return undo.description
}
