import type { CallFrame } from '../../sim/types.ts'
import { fmt } from '../../sim/builder.ts'

interface Props {
  frame: CallFrame | null
  algorithmId: string
}

function VarRow({ name, value, emphasis }: { name: string; value: string; emphasis?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 py-[3px] px-1 rounded ${emphasis ? 'bg-[var(--accent-soft)]' : ''}`}>
      <span className="font-mono text-[12.5px] text-[var(--text-dim)] w-20 shrink-0 truncate">{name}</span>
      <span className="font-mono text-[12.5px] text-[var(--text)] font-medium">{value}</span>
    </div>
  )
}

export default function VariableInspector({ frame, algorithmId }: Props) {
  if (!frame) {
    return <div className="p-4 text-sm text-[var(--text-dim)]">No call selected. Step the simulation or click a tree node to inspect its variables.</div>
  }
  const isPermute = algorithmId === 'permute'
  return (
    <div className="p-3 overflow-auto scroll-thin h-full">
      <div className="h-title mb-2">Call #{frame.callId} · depth {frame.depth}</div>
      <div className="text-[11px] text-[var(--text-dim)] mb-3 font-mono">
        {frame.functionName}({Object.entries(frame.params).map(([k, v]) => `${k}=${fmt(v)}`).join(', ')})
      </div>
      <div className="h-title mb-1">Parameters</div>
      <div className="mb-3">
        {Object.entries(frame.params).map(([k, v]) => (
          <VarRow key={k} name={k} value={fmt(v)} />
        ))}
      </div>
      <div className="h-title mb-1">{isPermute ? 'Working array (nums)' : 'Data structure (ds/vec)'}</div>
      <div className="mb-3">
        <VarRow name={isPermute ? 'nums' : 'ds'} value={fmt(frame.ds)} emphasis />
      </div>
      {Object.keys(frame.locals).length > 0 && (
        <>
          <div className="h-title mb-1">Locals</div>
          <div className="mb-3">
            {Object.entries(frame.locals).map(([k, v]) => (
              <VarRow key={k} name={k} value={fmt(v)} emphasis={k === 's'} />
            ))}
          </div>
        </>
      )}
      {frame.outcome && (
        <>
          <div className="h-title mb-1">Outcome</div>
          <div className="font-mono text-[12px] text-[var(--success)] px-1 py-[3px]">{frame.outcome}</div>
        </>
      )}
    </div>
  )
}
