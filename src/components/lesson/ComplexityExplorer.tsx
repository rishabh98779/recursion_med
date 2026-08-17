import { useState } from 'react'
import { ALGORITHMS } from '../../sim/registry.ts'
import { LESSONS } from '../../lessons/lessons.ts'

interface Props {
  algorithmId: string
  inputN: number
  onSetN: (n: number) => void
}

export default function ComplexityExplorer({ algorithmId, inputN, onSetN }: Props) {
  const algo = ALGORITHMS.find((a) => a.id === algorithmId)!
  const lesson = LESSONS[algorithmId]
  const [selN, setSelN] = useState(inputN)

  // compute call counts for n=1..selN using the actual simulator (small, safe)
  const series = (() => {
    const out: { n: number; calls: number }[] = []
    for (let n = 1; n <= Math.min(selN, algo.id === 'permute' ? 8 : 10); n++) {
      const arr = Array.from({ length: n }, (_, i) => (algo.id === 'subsequence' ? i + 1 : algo.id === 'subsetSum' ? (i % 2) + 1 : (i % 3) + 1))
      try {
        const r = algo.simulate({ arr, target: algo.defaultInput.target ?? (algo.id === 'combinationSum' ? arr[0] * 2 : 2) })
        out.push({ n, calls: r.totalCalls })
      } catch { out.push({ n, calls: 0 }) }
    }
    return out
  })()

  const maxCalls = Math.max(...series.map((s) => s.calls), 1)

  return (
    <div className="p-3 overflow-auto scroll-thin h-full text-[13px]">
      <div className="h-title mb-2">Complexity explorer</div>
      <div className="text-[var(--text)] mb-1">Time: <span className="font-mono text-[var(--accent)] font-semibold">{lesson.complexity.time}</span> · Space: <span className="font-mono text-[var(--accent)] font-semibold">{lesson.complexity.space}</span></div>
      <p className="text-[var(--text-dim)] text-[12px] mb-3 leading-relaxed">{lesson.complexity.explanation}</p>

      <div className="flex items-center gap-2 mb-2">
        <label className="text-[11px] text-[var(--text-dim)]">n =</label>
        <input type="number" min={1} max={10} value={selN} onChange={(e) => { const v = Math.max(1, Math.min(10, parseInt(e.target.value) || 1)); setSelN(v); onSetN(v) }} className="w-16 bg-[var(--panel-2)] border border-[var(--border)] rounded px-2 py-1 font-mono text-[12px] text-[var(--text)]" />
        <span className="text-[11px] text-[var(--text-dim)]">(actual calls measured by running the simulator)</span>
      </div>

      <div className="space-y-1.5">
        {series.map((s) => (
          <div key={s.n} className="flex items-center gap-2">
            <span className="font-mono text-[11px] text-[var(--text-dim)] w-10">n={s.n}</span>
            <div className="flex-1 h-4 bg-[var(--panel-2)] rounded overflow-hidden border border-[var(--border)]">
              <div className="h-full bg-[var(--accent)] transition-[width]" style={{ width: `${(s.calls / maxCalls) * 100}%` }} />
            </div>
            <span className="font-mono text-[11px] text-[var(--text)] w-16 text-right tabular-nums">{s.calls.toLocaleString()}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 h-title mb-1">Conceptual growth</div>
      <div className="space-y-1.5">
        {lesson.complexity.bars.map((b) => {
          const max = Math.max(...lesson.complexity.bars.map((x) => x.value))
          return (
            <div key={b.label} className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[var(--text-dim)] w-16">{b.label}</span>
              <div className="flex-1 h-4 bg-[var(--panel-2)] rounded overflow-hidden border border-[var(--border)]">
                <div className="h-full bg-[var(--take)] transition-[width]" style={{ width: `${Math.min(100, (b.value / max) * 100)}%` }} />
              </div>
              <span className="font-mono text-[11px] text-[var(--text)] w-20 text-right tabular-nums">{b.value.toLocaleString()}{b.note ? ` ` : ''}</span>
              {b.note && <span className="text-[10px] text-[var(--text-dim)]">{b.note}</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
