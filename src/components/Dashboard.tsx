import { useMemo } from 'react'
import { ALGORITHMS } from '../sim/registry.ts'
import { LESSONS } from '../lessons/lessons.ts'
import { SnapshotEngine } from '../sim/snapshot.ts'
import { MiniTree } from './lesson/MiniTree.tsx'

interface Props {
  onOpenAlgorithm: (id: string) => void
  onOpenCompare: () => void
  onComplete: number   // highest unlocked lesson number (1-based)
}

const PROGRESSION = [
  { from: 'subsequence', to: 'subsetSum', label: 'add running-sum state' },
  { from: 'subsetSum', to: 'combinationSum', label: 'allow reuse (index stays)' },
  { from: 'combinationSum', to: 'combinationSum2', label: 'binary → loop + dedup' },
  { from: 'combinationSum2', to: 'subsetsWithDup', label: 'every node is a subset' },
  { from: 'subsetsWithDup', to: 'permute', label: 'fill positions via swaps' },
]

export default function Dashboard({ onOpenAlgorithm, onOpenCompare, onComplete }: Props) {
  const previews = useMemo(() => ALGORITHMS.map((a) => {
    const sim = a.simulate(a.defaultInput)
    const eng = new SnapshotEngine(sim)
    return { a, sim, eng }
  }), [])

  return (
    <div className="flex-1 overflow-auto scroll-thin">
      <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 lg:py-10">
        {/* hero */}
        <div className="mb-8">
          <h1 className="text-3xl lg:text-4xl font-extrabold text-[var(--text)] tracking-tight">Recursion Lab</h1>
          <p className="mt-2 text-[var(--text-dim)] text-base lg:text-lg max-w-2xl">
            Learn recursion and backtracking by <b className="text-[var(--text)]">watching it execute</b> — step through calls, inspect variables, watch the call stack and recursion tree grow, and see exactly why each call happens.
          </p>
        </div>

        {/* learning progression */}
        <div className="panel p-4 lg:p-6 mb-8">
          <div className="h-title mb-4">Learning progression — how each pattern builds on the last</div>
          <div className="flex flex-col gap-3">
            {ALGORITHMS.map((a, i) => {
              const unlocked = i + 1 <= onComplete
              const pv = previews[i]
              return (
                <div key={a.id}>
                  <button
                    onClick={() => onOpenAlgorithm(a.id)}
                    className={`w-full text-left rounded-xl border p-3 lg:p-4 transition-colors flex flex-col lg:flex-row gap-4 lg:items-center ${unlocked ? 'border-[var(--border)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40' : 'border-[var(--border)] opacity-60'}`}
                  >
                    <div className="flex items-center gap-3 lg:w-64 shrink-0">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-sm ${unlocked ? 'bg-[var(--accent)] text-white' : 'bg-[var(--panel-2)] text-[var(--text-dim)]'}`}>{String(a.number).padStart(2, '0')}</div>
                      <div>
                        <div className="font-semibold text-[var(--text)]">{a.shortName}</div>
                        <div className="text-[12px] text-[var(--text-dim)]">{a.tagline}</div>
                      </div>
                    </div>
                    <div className="flex-1 h-28 min-h-0"><MiniTree result={pv.sim} engine={pv.eng} maxNodes={24} /></div>
                    <div className="lg:w-44 shrink-0 flex lg:flex-col gap-1 lg:items-end">
                      <span className="chip" style={{ background: 'var(--panel-2)', color: 'var(--text-dim)' }}>{pv.sim.totalCalls} calls</span>
                      <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{LESSONS[a.id].complexity.time}</span>
                    </div>
                  </button>
                  {i < ALGORITHMS.length - 1 && (
                    <div className="flex items-center gap-2 pl-6 py-1.5 text-[12px] text-[var(--text-dim)]">
                      <span className="text-[var(--accent)]">↓</span>
                      <span>{PROGRESSION[i].label}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={() => onOpenAlgorithm('subsequence')}>Start from Code 1 →</button>
            <button className="btn btn-outline" onClick={onOpenCompare}>Compare two algorithms</button>
          </div>
        </div>

        {/* the central experience */}
        <div className="panel p-5 mb-8">
          <div className="h-title mb-3">The central experience</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">
            {[
              ['Read concept', 'See code'],
              ['Run simulation', 'Watch recursion tree build'],
              ['Inspect every call', 'Inspect variables'],
              ['Watch call stack', 'Watch backtracking'],
              ['Step forward / backward', 'Read why the next call happens'],
              ['Answer "what happens next?"', 'Draw the tree yourself'],
            ].flat().map((s, i) => (
              <div key={i} className="rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2 text-[var(--text)]">{s}</div>
            ))}
          </div>
          <div className="mt-4 text-[var(--text-dim)] text-[12.5px] leading-relaxed">
            At any moment you should be able to answer: <i>Where am I? What call am I in? What variables exist? What line is executing? Why did this call happen? What choice was made? What will happen next? What will be undone?</i> These questions drive the UI.
          </div>
        </div>

        <div className="text-[11px] text-[var(--text-dim)] text-center pb-4">
          Recursion Lab · frontend-only · all execution simulated deterministically in your browser
        </div>
      </div>
    </div>
  )
}
