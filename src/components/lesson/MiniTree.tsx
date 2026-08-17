import { useMemo } from 'react'
import type { SimulationResult } from '../../sim/types.ts'
import { SnapshotEngine } from '../../sim/snapshot.ts'

interface Props {
  result: SimulationResult
  engine: SnapshotEngine
  maxNodes?: number
}

const NW = 78
const NH = 36
const HG = 8
const VG = 52

function layout(result: SimulationResult, maxNodes: number) {
  const layoutMap = new Map<number, { x: number; y: number; id: number }>()
  let cursor = 0
  let count = 0
  function assign(id: number, depth: number) {
    if (count >= maxNodes) return
    count++
    const kids = result.frames.get(id)!.childrenCallIds
    if (kids.length === 0) {
      const x = cursor * (NW + HG); cursor++
      layoutMap.set(id, { x, y: depth * VG, id }); return x as number
    }
    let sum = 0
    for (const c of kids) {
      const r = assign(c, depth + 1)
      if (r == null) continue
      sum += r
    }
    if (count > maxNodes) return null
    const cx = kids.length ? sum / kids.length : 0
    layoutMap.set(id, { x: cx, y: depth * VG, id })
    return cx
  }
  assign(result.rootCallId, 0)
  return layoutMap
}

export function MiniTree({ result, engine, maxNodes = 60 }: Props) {
  const lay = useMemo(() => layout(result, maxNodes), [result, maxNodes])
  const ids = [...lay.keys()].sort((a, b) => a - b)
  const maxX = Math.max(...ids.map((i) => lay.get(i)!.x)) + NW
  const maxY = Math.max(...ids.map((i) => lay.get(i)!.y)) + NH
  return (
    <div className="h-full w-full overflow-auto scroll-thin bg-[var(--panel-2)] rounded-lg p-2">
      <svg width={maxX} height={maxY}>
        {ids.map((id) => {
          const l = lay.get(id)!
          const f = result.frames.get(id)!
          const p = f.parentCallId
          let px: number | undefined, py: number | undefined
          if (p != null && lay.has(p)) { px = lay.get(p)!.x + NW / 2; py = lay.get(p)!.y + NH }
          const color = f.status === 'leaf-success' ? 'var(--success)' : f.status === 'leaf-fail' ? 'var(--fail)' : 'var(--border)'
          return (
            <g key={id}>
              {px != null && py != null && <path d={`M ${px} ${py} C ${px} ${(py + l.y) / 2}, ${l.x + NW / 2} ${(py + l.y) / 2}, ${l.x + NW / 2} ${l.y}`} fill="none" stroke="var(--border)" strokeWidth={1} />}
              <rect x={l.x} y={l.y} width={NW} height={NH} rx={6} fill="var(--panel)" stroke={color} strokeWidth={1.2} />
              <text x={l.x + 5} y={l.y + 14} fontSize="9" fontFamily="monospace" fill="var(--text)">#{id}</text>
              <text x={l.x + 5} y={l.y + 28} fontSize="8.5" fontFamily="monospace" fill="var(--text-dim)">[{f.ds.join(',')}]</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
