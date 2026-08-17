import { useState } from 'react'
import type { AlgorithmDef, AlgorithmInput } from '../../sim/types.ts'

interface Props {
  algorithm: AlgorithmDef
  input: AlgorithmInput
  onApply: (i: AlgorithmInput) => void
  onSimulate: () => void
}

const LIMITS: Record<string, { maxN: number; allowTarget: boolean; allowDuplicates: boolean }> = {
  subsequence: { maxN: 8, allowTarget: false, allowDuplicates: true },
  subsetSum: { maxN: 8, allowTarget: true, allowDuplicates: true },
  combinationSum: { maxN: 8, allowTarget: true, allowDuplicates: true },
  combinationSum2: { maxN: 12, allowTarget: true, allowDuplicates: true },
  subsetsWithDup: { maxN: 12, allowTarget: false, allowDuplicates: true },
  permute: { maxN: 7, allowTarget: false, allowDuplicates: true },
}

export default function InputEditor({ algorithm, input, onApply, onSimulate }: Props) {
  const lim = LIMITS[algorithm.id] ?? { maxN: 8, allowTarget: false, allowDuplicates: true }
  const [arrStr, setArrStr] = useState(input.arr.join(', '))
  const [targetStr, setTargetStr] = useState(String(input.target ?? 0))
  const [err, setErr] = useState<string | null>(null)

  function parse(): AlgorithmInput | null {
    const nums = arrStr.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean).map(Number)
    if (nums.some((x) => !Number.isFinite(x))) { setErr('Array must contain numbers separated by commas.'); return null }
    if (nums.length < 1) { setErr('Array must have at least one element.'); return null }
    if (nums.length > lim.maxN) { setErr(`Array length ${nums.length} exceeds the limit of ${lim.maxN} for this algorithm (to keep the tree browser-friendly).`); return null }
    if (nums.some((x) => x < 0) && (algorithm.id === 'combinationSum' || algorithm.id === 'combinationSum2')) {
      setErr('Combination Sum candidates should be positive.'); return null
    }
    let target: number | undefined
    if (lim.allowTarget) {
      target = Number(targetStr)
      if (!Number.isFinite(target)) { setErr('Target must be a number.'); return null }
    }
    setErr(null)
    return { arr: nums, target }
  }

  function apply() {
    const i = parse()
    if (i) onApply(i)
  }
  function simulate() {
    const i = parse()
    if (i) { onApply(i); onSimulate() }
  }

  const est = algorithm.estimateCalls(input)

  return (
    <div className="p-3">
      <div className="h-title mb-2">Input playground</div>
      <label className="block text-[11px] text-[var(--text-dim)] mb-1">Array (comma-separated, max {lim.maxN} elements{lim.allowDuplicates ? '' : ', unique only'})</label>
      <input
        className="w-full font-mono text-[12.5px] rounded-lg border border-[var(--border)] bg-[var(--code-bg)] px-2 py-1.5 text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
        value={arrStr} onChange={(e) => setArrStr(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') apply() }}
        aria-label="Array input"
      />
      {lim.allowTarget && (
        <>
          <label className="block text-[11px] text-[var(--text-dim)] mt-2 mb-1">Target {algorithm.id === 'subsetSum' ? 'sum' : 'target'}</label>
          <input
            className="w-full font-mono text-[12.5px] rounded-lg border border-[var(--border)] bg-[var(--code-bg)] px-2 py-1.5 text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            value={targetStr} onChange={(e) => setTargetStr(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') apply() }}
            aria-label="Target input"
          />
        </>
      )}
      {err && <div className="mt-2 text-[12px] text-[var(--fail)]">{err}</div>}
      <div className="mt-2 text-[11px] text-[var(--text-dim)]">
        Estimated calls for current input: <span className="font-mono text-[var(--text)]">{est.toLocaleString()}</span>
        {est > 12000 && <span className="text-[var(--skip)]"> ⚠ large tree</span>}
      </div>
      <div className="mt-3 flex gap-2">
        <button className="btn btn-outline flex-1" onClick={apply}>Apply</button>
        <button className="btn btn-primary flex-1" onClick={simulate}>Simulate</button>
      </div>
    </div>
  )
}
