import type { CallFrame } from '../../sim/types.ts'
import { fmt } from '../../sim/builder.ts'

interface Props {
  stack: CallFrame[]      // bottom..top order
  currentCallId: number | null
  onSelect: (id: number) => void
  algorithmId: string
}

export default function CallStack({ stack, currentCallId, onSelect, algorithmId }: Props) {
  const reversed = [...stack].reverse() // top first
  return (
    <div className="h-full overflow-auto scroll-thin p-3">
      {stack.length === 0 && (
        <div className="text-sm text-[var(--text-dim)]">Call stack is empty. Press ▶ or Step forward to begin execution.</div>
      )}
      <div className="space-y-1.5">
        {reversed.map((f, i) => {
          const isTop = i === 0
          const isCurrent = f.callId === currentCallId
          return (
            <div
              key={f.callId}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(f.callId)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(f.callId) }}
              className={`stack-frame-enter cursor-pointer rounded-lg border px-3 py-2 transition-colors ${isCurrent ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-[var(--border)] bg-[var(--panel)] hover:bg-[var(--panel-2)]'}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12.5px] font-semibold text-[var(--text)]">{f.functionName}</span>
                <span className="text-[10px] font-mono text-[var(--text-dim)]">#{f.callId} · d{f.depth}</span>
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-mono text-[var(--text-dim)]">
                {Object.entries(f.params).slice(0, 4).map(([k, v]) => (
                  <span key={k}><span className="text-[var(--text-dim)]/70">{k}=</span><span className="text-[var(--text)]">{fmt(v)}</span></span>
                ))}
                <span><span className="text-[var(--text-dim)]/70">{algorithmId === 'permute' ? 'nums' : 'ds'}=</span><span className="text-[var(--text)]">{fmt(f.ds)}</span></span>
              </div>
              {isTop && <div className="mt-1 text-[10px] uppercase tracking-wider text-[var(--accent)] font-semibold">← top of stack (executing)</div>}
            </div>
          )
        })}
      </div>
      <div className="mt-3 text-[11px] text-[var(--text-dim)] leading-relaxed border-t border-[var(--border)] pt-2">
        The <b>call stack</b> shows currently <i>active</i> calls. The <b>recursion tree</b> shows <i>all</i> calls (active + finished) created during the traversal.
      </div>
    </div>
  )
}
