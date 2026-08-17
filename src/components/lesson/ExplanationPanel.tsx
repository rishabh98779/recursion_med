import type { ExecutionEvent, CallFrame, SimSnapshot } from '../../sim/types.ts'
import { fmt } from '../../sim/builder.ts'

interface Props {
  snapshot: SimSnapshot | null
  currentFrame: CallFrame | null
  parentFrame: CallFrame | null
  event: ExecutionEvent | null
  algorithmId: string
}

// Renders the "WHY THIS CALL?" panel from current simulation state.
export default function ExplanationPanel({ snapshot, currentFrame, parentFrame, event, algorithmId }: Props) {
  if (!event || !currentFrame) {
    return (
      <div className="p-4 text-sm text-[var(--text-dim)]">
        <div className="h-title mb-2">Why this call?</div>
        Press <b>Step forward</b> or <b>Run</b> to begin. Each event here explains exactly what is happening and why.
      </div>
    )
  }

  const f = currentFrame
  const idxName = algorithmId === 'subsequence' ? 'idx'
    : algorithmId === 'subsetSum' ? 'ind'
    : algorithmId === 'permute' ? 'index'
    : algorithmId === 'subsetsWithDup' ? 'ind'
    : 'ind'
  const dsName = algorithmId === 'subsequence' ? 'vec' : algorithmId === 'permute' ? 'nums' : 'ds'

  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px] leading-relaxed">
      <div className="h-title mb-1">Why this call? / What just happened</div>
      <div className="text-[var(--text)] mb-3">{event.explanation}</div>

      <div className="h-title mb-1">Current call</div>
      <div className="font-mono text-[12px] text-[var(--accent)] mb-3">
        {f.functionName}({Object.entries(f.params).map(([k, v]) => `${k}=${fmt(v)}`).join(', ')}){ ' — '}{dsName}={fmt(f.ds)}
      </div>

      {parentFrame && (
        <>
          <div className="h-title mb-1">Why did we get here?</div>
          <div className="bg-[var(--panel-2)] rounded-lg p-2.5 mb-3 text-[12.5px]">
            <div className="text-[var(--text-dim)] mb-1">Previous (caller) state:</div>
            <div className="font-mono text-[12px] mb-2">
              {idxName}={fmt(parentFrame.params[idxName] ?? parentFrame.params.ind ?? parentFrame.params.index)}
              {parentFrame.params.target != null && <>, target={fmt(parentFrame.params.target)}</>}
              {parentFrame.locals.s != null && <>, s={fmt(parentFrame.locals.s)}</>}
              {parentFrame.params.sum != null && <>, sum={fmt(parentFrame.params.sum)}</>}
              {', '}{dsName}={fmt(parentFrame.ds)}
            </div>
            <div className="text-[var(--text-dim)] mb-1">Decision that created this call:</div>
            <div className="font-mono text-[12px] text-[var(--take)] font-semibold">{f.decisionLabel}</div>
            <div className="text-[var(--text-dim)] mt-2 mb-1">State change:</div>
            <ChangeRows parent={parentFrame} child={f} algorithmId={algorithmId} idxName={idxName} />
          </div>
        </>
      )}

      <div className="h-title mb-1">Executing line</div>
      <div className="font-mono text-[12px] text-[var(--text-dim)]">line {event.codeLine} · {event.type.replace(/_/g, ' ')}</div>
    </div>
  )
}

function ChangeRows({ parent, child, algorithmId, idxName }: { parent: CallFrame; child: CallFrame; algorithmId: string; idxName: string }) {
  const rows: { name: string; from: string; to: string; changed: boolean }[] = []
  const pIdx = parent.params[idxName] ?? parent.params.ind ?? parent.params.index
  const cIdx = child.params[idxName] ?? child.params.ind ?? child.params.index
  rows.push({ name: idxName, from: fmt(pIdx), to: fmt(cIdx), changed: String(pIdx) !== String(cIdx) })
  if (parent.params.target != null) {
    rows.push({ name: 'target', from: fmt(parent.params.target), to: fmt(child.params.target), changed: String(parent.params.target) !== String(child.params.target) })
  }
  if (parent.locals.s != null || child.locals.s != null) {
    const ps = parent.locals.s, cs = child.locals.s
    rows.push({ name: 's', from: fmt(ps), to: fmt(cs), changed: String(ps) !== String(cs) })
  }
  const dsName = algorithmId === 'subsequence' ? 'vec' : algorithmId === 'permute' ? 'nums' : 'ds'
  rows.push({ name: dsName, from: fmt(parent.ds), to: fmt(child.ds), changed: JSON.stringify(parent.ds) !== JSON.stringify(child.ds) })
  return (
    <div className="font-mono text-[12px] space-y-0.5">
      {rows.map((r) => (
        <div key={r.name}>
          <span className="text-[var(--text-dim)]">{r.name}:</span>{' '}
          <span className="text-[var(--text-dim)]">{r.from}</span>
          <span className="text-[var(--text-dim)]"> → </span>
          <span className={r.changed ? 'text-[var(--take)] font-semibold' : 'text-[var(--text-dim)]'}>{r.to}</span>
          {!r.changed && <span className="text-[var(--text-dim)]/70"> (unchanged)</span>}
        </div>
      ))}
    </div>
  )
}
