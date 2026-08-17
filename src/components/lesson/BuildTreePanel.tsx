import { useMemo, useState } from 'react'
import type { SimulationResult } from '../../sim/types.ts'

interface Props {
  result: SimulationResult
}

interface Pending {
  callId: number
  options: { label: string; childCallId: number; correct: boolean }[]
  prompt: string
}

// Build-the-tree mode: expose each call's actual children as "choices" the student must pick.
// We reveal a node only after the student selects ALL of its children's decisions correctly.
export default function BuildTreePanel({ result }: Props) {
  const [revealed, setRevealed] = useState<Set<number>>(new Set([result.rootCallId]))
  const [pending, setPending] = useState<Pending | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)

  const root = result.frames.get(result.rootCallId)!

  function ask(callId: number): Pending | null {
    const f = result.frames.get(callId)!
    const kids = f.childrenCallIds.map((cid) => result.frames.get(cid)!)
    if (kids.length === 0) return null
    return {
      callId,
      prompt: `Call #${callId} (${f.functionName}). What choices exist from this node?`,
      options: kids.map((k) => ({ label: k.decisionLabel, childCallId: k.callId, correct: true })),
    }
  }

  // For a node, present its children as buttons; clicking each "reveals" that child.
  function openNode(callId: number) {
    const p = ask(callId)
    setPending(p)
    setPicked(null)
    setWrong(null)
  }

  function choose(label: string, childId: number) {
    if (!pending) return
    setPicked(label)
    setRevealed((r) => new Set(r).add(childId))
    setWrong(null)
  }

  const frontier = useMemo(() => {
    // revealed nodes whose children are not all revealed => candidates to expand
    const out: number[] = []
    for (const id of revealed) {
      const f = result.frames.get(id)!
      const kids = f.childrenCallIds
      if (kids.length > 0 && kids.some((c) => !revealed.has(c))) out.push(id)
    }
    return out.sort((a, b) => a - b)
  }, [revealed, result])

  const totalNodes = result.totalCalls
  const done = revealed.size >= totalNodes

  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px]">
      <div className="h-title mb-2">Draw the tree yourself</div>
      <p className="text-[var(--text-dim)] text-[12.5px] mb-3 leading-relaxed">
        Build the recursion tree by predicting the choices at each node. Start from the root and expand each call by selecting the decisions that exist there. This trains you to mentally construct recursion trees.
      </p>

      <div className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] p-2 mb-3 text-[11px] text-[var(--text-dim)]">
        Revealed: {revealed.size} / {totalNodes} nodes
        <div className="h-1.5 mt-1 bg-[var(--panel)] rounded-full overflow-hidden"><div className="h-full bg-[var(--accent)]" style={{ width: `${(revealed.size / totalNodes) * 100}%` }} /></div>
      </div>

      {done && (
        <div className="rounded-lg border border-[var(--take)] bg-[var(--take-soft)] p-3 mb-3">
          <b>Tree complete!</b> You revealed all {totalNodes} nodes. The tree mirrors the algorithm's actual DFS traversal.
        </div>
      )}

      {frontier.length > 0 && !pending && (
        <>
          <div className="h-title mb-1">Nodes ready to expand</div>
          <div className="flex flex-wrap gap-2 mb-3">
            {frontier.map((id) => (
              <button key={id} className="btn btn-outline" onClick={() => openNode(id)}>
                Expand #{id}
              </button>
            ))}
          </div>
        </>
      )}

      {pending && (
        <div className="rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] p-3">
          <div className="font-medium text-[var(--text)] mb-2">{pending.prompt}</div>
          <div className="flex flex-wrap gap-2">
            {pending.options.map((o) => {
              const isPicked = revealed.has(o.childCallId)
              return (
                <button
                  key={o.label}
                  onClick={() => choose(o.label, o.childCallId)}
                  className={`btn ${isPicked ? 'btn-primary' : 'btn-outline'}`}
                  disabled={isPicked}
                >
                  {isPicked ? '✓ ' : ''}{o.label}
                </button>
              )
            })}
          </div>
          {pending.options.length === 1 && (
            <div className="text-[11px] text-[var(--text-dim)] mt-2">This node has only one choice (a single recursive branch).</div>
          )}
          {revealed.size >= totalNodes && (
            <div className="mt-3 text-[var(--take)] text-[12.5px]">All children revealed for this node.</div>
          )}
          <button className="btn btn-ghost mt-3 text-[12px]" onClick={() => setPending(null)}>Close</button>
        </div>
      )}

      {wrong && <div className="mt-2 text-[var(--fail)] text-[12px]">{wrong}</div>}
    </div>
  )
}
