import type { OutputEntry } from '../../sim/types.ts'

interface Props {
  outputs: OutputEntry[]
  totalExpected: number
}

export default function OutputPanel({ outputs, totalExpected }: Props) {
  return (
    <div className="h-full overflow-auto scroll-thin p-3">
      {outputs.length === 0 && <div className="text-sm text-[var(--text-dim)]">No output yet. Output appears here in DFS traversal order as the algorithm reaches base cases.</div>}
      <div className="font-mono text-[12.5px] space-y-0.5">
        {outputs.map((o, i) => (
          <div key={i} className="flex items-baseline gap-2 animate-fadeIn">
            <span className="text-[var(--text-dim)]/60 w-6 text-right tabular-nums">{i + 1}</span>
            <span className={o.kind === 'success' ? 'text-[var(--success)]' : 'text-[var(--text)]'}>{o.label}</span>
          </div>
        ))}
      </div>
      {totalExpected > 0 && (
        <div className="mt-3 text-[11px] text-[var(--text-dim)] border-t border-[var(--border)] pt-2">
          {outputs.length} / {totalExpected} results produced so far
        </div>
      )}
    </div>
  )
}
