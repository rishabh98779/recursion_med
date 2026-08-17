import { useMemo, useState } from 'react'
import { ALGORITHMS } from '../../sim/registry.ts'
import type { AlgorithmDef, SimulationResult } from '../../sim/types.ts'
import { SnapshotEngine } from '../../sim/snapshot.ts'
import { MiniTree } from './MiniTree.tsx'

interface Props {
  onOpenAlgorithm: (id: string) => void
}

interface Row { label: string; a: string; b: string }

function buildRows(a: AlgorithmDef, b: AlgorithmDef): Row[] {
  const idA = a.id, idB = b.id
  const rows: Row[] = []
  const binary = new Set(['subsequence', 'subsetSum', 'combinationSum'])
  rows.push({
    label: 'Recursion structure',
    a: binary.has(idA) ? 'Binary (TAKE / DON\'T TAKE)' : idA === 'permute' ? 'Position-filling (n branches)' : 'Loop (one branch per candidate)',
    b: binary.has(idB) ? 'Binary (TAKE / DON\'T TAKE)' : idB === 'permute' ? 'Position-filling (n branches)' : 'Loop (one branch per candidate)',
  })
  rows.push({
    label: 'Choice mechanism',
    a: binary.has(idA) ? 'push_back → recurse → pop_back' : idA === 'permute' ? 'swap → recurse → swap back' : 'push_back → recurse → pop_back (in loop)',
    b: binary.has(idB) ? 'push_back → recurse → pop_back' : idB === 'permute' ? 'swap → recurse → swap back' : 'push_back → recurse → pop_back (in loop)',
  })
  rows.push({
    label: 'Index movement on TAKE',
    a: idA === 'combinationSum' ? 'ind stays (reuse)' : binary.has(idA) ? 'ind + 1' : idA === 'permute' ? 'index + 1' : 'i + 1',
    b: idB === 'combinationSum' ? 'ind stays (reuse)' : binary.has(idB) ? 'ind + 1' : idB === 'permute' ? 'index + 1' : 'i + 1',
  })
  rows.push({
    label: 'Carried state',
    a: idA === 'subsetSum' ? 'ds + running sum s' : idA === 'permute' ? 'shared array nums' : 'ds',
    b: idB === 'subsetSum' ? 'ds + running sum s' : idB === 'permute' ? 'shared array nums' : 'ds',
  })
  rows.push({
    label: 'Backtracking operation',
    a: idA === 'subsetSum' ? 'pop_back + subtract s' : idA === 'permute' ? 'swap back' : 'pop_back',
    b: idB === 'subsetSum' ? 'pop_back + subtract s' : idB === 'permute' ? 'swap back' : 'pop_back',
  })
  rows.push({
    label: 'Base case',
    a: baseCaseLabel(idA), b: baseCaseLabel(idB),
  })
  rows.push({
    label: 'Output / success condition',
    a: successLabel(idA), b: successLabel(idB),
  })
  rows.push({
    label: 'Duplicate handling',
    a: dupLabel(idA), b: dupLabel(idB),
  })
  rows.push({
    label: 'Reuse allowed',
    a: idA === 'combinationSum' ? 'Yes (same index)' : 'No', b: idB === 'combinationSum' ? 'Yes (same index)' : 'No',
  })
  return rows
}
function baseCaseLabel(id: string): string {
  switch (id) {
    case 'subsequence': return 'idx >= n'
    case 'subsetSum': return 'ind == n'
    case 'combinationSum': return 'ind == arr.size()'
    case 'combinationSum2': return 'target == 0'
    case 'subsetsWithDup': return '(none — every node saved)'
    case 'permute': return 'index == nums.size()'
    default: return ''
  }
}
function successLabel(id: string): string {
  switch (id) {
    case 'subsequence': return 'always (print ds)'
    case 'subsetSum': return 's == sum'
    case 'combinationSum': return 'target == 0'
    case 'combinationSum2': return 'target == 0'
    case 'subsetsWithDup': return 'every node'
    case 'permute': return 'always (save nums)'
    default: return ''
  }
}
function dupLabel(id: string): string {
  if (id === 'combinationSum2' || id === 'subsetsWithDup') return 'same-level duplicate skip'
  if (id === 'subsequence' || id === 'subsetSum' || id === 'combinationSum' || id === 'permute') return 'none'
  return 'none'
}

export default function CompareView({ onOpenAlgorithm }: Props) {
  const [aId, setAId] = useState('subsequence')
  const [bId, setBId] = useState('subsetSum')
  const a = ALGORITHMS.find((x) => x.id === aId)!
  const b = ALGORITHMS.find((x) => x.id === bId)!

  const simA = useMemo(() => a.simulate(a.defaultInput), [a])
  const simB = useMemo(() => b.simulate(b.defaultInput), [b])
  const engA = useMemo(() => new SnapshotEngine(simA), [simA])
  const engB = useMemo(() => new SnapshotEngine(simB), [simB])
  const rows = useMemo(() => buildRows(a, b), [a, b])

  return (
    <div className="h-full overflow-auto scroll-thin p-4 space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[var(--text)]">Side-by-side comparison</h2>
        <p className="text-[var(--text-dim)] text-sm mt-1">Pick two algorithms to see how one recursion pattern evolves into another. The mini-trees show each algorithm's default input.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="panel p-3">
          <label className="h-title block mb-2">Algorithm A</label>
          <select className="w-full bg-[var(--panel-2)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-sm text-[var(--text)]" value={aId} onChange={(e) => setAId(e.target.value)}>
            {ALGORITHMS.map((al) => <option key={al.id} value={al.id}>{al.number}. {al.shortName}</option>)}
          </select>
        </div>
        <div className="panel p-3">
          <label className="h-title block mb-2">Algorithm B</label>
          <select className="w-full bg-[var(--panel-2)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-sm text-[var(--text)]" value={bId} onChange={(e) => setBId(e.target.value)}>
            {ALGORITHMS.map((al) => <option key={al.id} value={al.id}>{al.number}. {al.shortName}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="panel p-2 flex flex-col">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="font-semibold text-[var(--text)]">{a.shortName}</span>
            <button className="btn btn-ghost !text-[11px] !px-2 !py-1" onClick={() => onOpenAlgorithm(a.id)}>Open →</button>
          </div>
          <div className="h-56"><MiniTree result={simA} engine={engA} maxNodes={40} /></div>
        </div>
        <div className="panel p-2 flex flex-col">
          <div className="flex items-center justify-between px-2 py-1">
            <span className="font-semibold text-[var(--text)]">{b.shortName}</span>
            <button className="btn btn-ghost !text-[11px] !px-2 !py-1" onClick={() => onOpenAlgorithm(b.id)}>Open →</button>
          </div>
          <div className="h-56"><MiniTree result={simB} engine={engB} maxNodes={40} /></div>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="bg-[var(--panel-2)] text-left">
              <th className="px-3 py-2 h-title">Aspect</th>
              <th className="px-3 py-2 h-title text-[var(--accent)]">{a.shortName}</th>
              <th className="px-3 py-2 h-title text-[var(--success)]">{b.shortName}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.label} className={i % 2 ? 'bg-[var(--panel-2)]/40' : ''}>
                <td className="px-3 py-2 font-medium text-[var(--text-dim)] align-top">{r.label}</td>
                <td className="px-3 py-2 font-mono text-[var(--text)] align-top">{r.a}</td>
                <td className="px-3 py-2 font-mono text-[var(--text)] align-top">{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
