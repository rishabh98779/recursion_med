interface Props {
  isPlaying: boolean
  atStart: boolean
  atEnd: boolean
  eventIndex: number
  total: number
  speed: number
  onRun: () => void
  onPause: () => void
  onReset: () => void
  onStepFwd: () => void
  onStepBack: () => void
  onJumpEnd: () => void
  onJumpStart: () => void
  onSpeed: (s: number) => void
}

export default function Controls(p: Props) {
  const pct = p.total > 0 ? ((p.eventIndex + 1) / p.total) * 100 : 0
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1 bg-[var(--panel-2)] rounded-lg p-1 border border-[var(--border)]">
        <button className="btn btn-ghost !px-2" onClick={p.onJumpStart} disabled={p.atStart} aria-label="Jump to start" title="Jump to start">⏮</button>
        <button className="btn btn-ghost !px-2" onClick={p.onStepBack} disabled={p.atStart} aria-label="Step backward" title="Step backward (←)">◀</button>
        {p.isPlaying ? (
          <button className="btn btn-primary !px-3" onClick={p.onPause} aria-label="Pause">⏸ Pause</button>
        ) : (
          <button className="btn btn-primary !px-3" onClick={p.onRun} disabled={p.atEnd} aria-label="Run">▶ Run</button>
        )}
        <button className="btn btn-ghost !px-2" onClick={p.onStepFwd} disabled={p.atEnd} aria-label="Step forward" title="Step forward (→)">▶</button>
        <button className="btn btn-ghost !px-2" onClick={p.onJumpEnd} disabled={p.atEnd} aria-label="Jump to end" title="Jump to end">⏭</button>
        <button className="btn btn-outline !px-2" onClick={p.onReset} aria-label="Reset">⏹ Reset</button>
      </div>

      <div className="flex items-center gap-2 flex-1 min-w-[180px]">
        <span className="text-[11px] text-[var(--text-dim)] whitespace-nowrap">Slow</span>
        <input
          type="range" min={0.5} max={20} step={0.5} value={p.speed}
          onChange={(e) => p.onSpeed(parseFloat(e.target.value))}
          className="flex-1 accent-[var(--accent)]"
          aria-label="Speed"
        />
        <span className="text-[11px] text-[var(--text-dim)] whitespace-nowrap">Fast</span>
        <span className="text-[11px] font-mono text-[var(--text-dim)] w-10 text-right">{p.speed}x</span>
      </div>

      <div className="flex items-center gap-2 min-w-[160px]">
        <div className="flex-1 h-1.5 bg-[var(--panel-2)] rounded-full overflow-hidden border border-[var(--border)]">
          <div className="h-full bg-[var(--accent)] transition-[width] duration-150" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[11px] font-mono text-[var(--text-dim)] tabular-nums whitespace-nowrap">
          {Math.max(0, p.eventIndex + 1)}/{p.total}
        </span>
      </div>
    </div>
  )
}
