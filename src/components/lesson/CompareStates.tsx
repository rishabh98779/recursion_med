import type { CallFrame, SimulationResult } from '../../sim/types.ts'
import { fmt } from '../../sim/builder.ts'

interface Props {
  result: SimulationResult
  callA: CallFrame | null
  callB: CallFrame | null
  algorithmId: string
}

const idxName = (algo: string) =>
  algo === 'subsequence' ? 'idx' : algo === 'permute' ? 'index' : 'ind'
const dsName = (algo: string) =>
  algo === 'subsequence' ? 'vec' : algo === 'permute' ? 'nums' : 'ds'

export default function CompareStates({ result, callA, callB, algorithmId }: Props) {
  const ix = idxName(algorithmId)
  const ds = dsName(algorithmId)
  if (!callA || !callB) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">Select a node, then Shift+click another node (or click "Compare" on a node) to compare their states.</div>
  }
  const keys = Array.from(new Set([...Object.keys(callA.params), ...Object.keys(callB.params)]))
  const changes: { name: string; a: string; b: string; changed: boolean }[] = []
  for (const k of keys) {
    const a = callA.params[k], b = callB.params[k]
    changes.push({ name: k, a: fmt(a), b: fmt(b), changed: JSON.stringify(a) !== JSON.stringify(b) })
  }
  changes.push({ name: ds, a: fmt(callA.ds), b: fmt(callB.ds), changed: JSON.stringify(callA.ds) !== JSON.stringify(callB.ds) })
  if (callA.locals.s != null || callB.locals.s != null) {
    changes.push({ name: 's', a: fmt(callA.locals.s), b: fmt(callB.locals.s), changed: JSON.stringify(callA.locals.s) !== JSON.stringify(callB.locals.s) })
  }

  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px]">
      <div className="grid grid-cols-2 gap-2 mb-3">
        <StateBox frame={callA} title="State A" color="var(--accent)" ix={ix} ds={ds} />
        <StateBox frame={callB} title="State B" color="var(--success)" ix={ix} ds={ds} />
      </div>
      <div className="h-title mb-1">Changes</div>
      <div className="font-mono text-[12px] space-y-0.5 mb-3">
        {changes.map((c) => (
          <div key={c.name} className={c.changed ? '' : 'opacity-60'}>
            <span className="text-[var(--text-dim)]">{c.name}:</span>{' '}
            <span className="text-[var(--accent)]">{c.a}</span>
            <span className="text-[var(--text-dim)]"> → </span>
            <span className={c.changed ? 'text-[var(--success)] font-semibold' : 'text-[var(--text-dim)]'}>{c.b}</span>
            {!c.changed && <span className="text-[var(--text-dim)]/70"> (unchanged)</span>}
          </div>
        ))}
      </div>
      <div className="h-title mb-1">Cause</div>
      <div className="text-[var(--text)]">
        B was reached by the decision <span className="font-mono text-[var(--take)] font-semibold">{callB.decisionLabel}</span> from call #{callB.parentCallId}.
      </div>
    </div>
  )
}

function StateBox({ frame, title, color, ix, ds }: { frame: CallFrame; title: string; color: string; ix: string; ds: string }) {
  return (
    <div className="rounded-lg border p-2.5" style={{ borderColor: color }}>
      <div className="text-[10px] uppercase font-semibold mb-1" style={{ color }}>{title} · #{frame.callId}</div>
      <div className="font-mono text-[11.5px] space-y-0.5">
        {Object.entries(frame.params).map(([k, v]) => (
          <div key={k}><span className="text-[var(--text-dim)]">{k}=</span><span className="text-[var(--text)]">{fmt(v)}</span></div>
        ))}
        <div><span className="text-[var(--text-dim)]">{ds}=</span><span className="text-[var(--text)]">{fmt(frame.ds)}</span></div>
        {frame.locals.s != null && <div><span className="text-[var(--text-dim)]">s=</span><span className="text-[var(--text)]">{fmt(frame.locals.s)}</span></div>}
      </div>
    </div>
  )
}
