import { useEffect, useMemo, useRef, useState } from 'react'
import type { CallFrame, SimulationResult } from '../../sim/types.ts'
import { SnapshotEngine } from '../../sim/snapshot.ts'
import { fmt } from '../../sim/builder.ts'

interface Props {
  result: SimulationResult
  engine: SnapshotEngine
  eventIndex: number
  currentCallId: number
  selectedCallId: number | null
  compareCallId: number | null
  onSelect: (id: number) => void
  onCompare: (id: number) => void
  algorithmId: string
}

const NODE_W = 132
const NODE_H = 56
const H_GAP = 16
const V_GAP = 70

interface Layout {
  callId: number
  x: number
  y: number
  parentX?: number
  parentY?: number
}

// Assign x positions by in-order leaf traversal so subtrees don't overlap.
function layoutTree(result: SimulationResult): Map<number, Layout> {
  const layout = new Map<number, Layout>()
  let cursor = 0
  const children = (id: number) => result.frames.get(id)!.childrenCallIds
  function assign(id: number, depth: number, parentX?: number, parentY?: number) {
    const kids = children(id)
    if (kids.length === 0) {
      const x = cursor * (NODE_W + H_GAP)
      cursor++
      layout.set(id, { callId: id, x, y: depth * V_GAP, parentX, parentY })
      return x
    }
    let sum = 0
    for (const c of kids) sum += assign(c, depth + 1, undefined, undefined)
    const cx = sum / kids.length
    layout.set(id, { callId: id, x: cx, y: depth * V_GAP, parentX, parentY })
    // patch children parentX/parentY
    for (const c of kids) {
      const l = layout.get(c)!
      l.parentX = cx
      l.parentY = depth * V_GAP + NODE_H
    }
    return cx
  }
  assign(result.rootCallId, 0)
  return layout
}

const decisionColor: Record<string, string> = {
  take: 'var(--take)', skip: 'var(--skip)', recurse: 'var(--accent)',
  swap: '#c9a0ff', root: 'var(--text-dim)', 'skip-dup': 'var(--skip)',
  prune: 'var(--fail)', continue: 'var(--accent)',
}

const statusBorder: Record<string, string> = {
  active: 'var(--accent)',
  returned: 'var(--border)',
  'leaf-success': 'var(--success)',
  'leaf-fail': 'var(--fail)',
  pruned: 'var(--skip)',
}

export default function RecursionTree({ result, engine, eventIndex, currentCallId, selectedCallId, compareCallId, onSelect, onCompare, algorithmId }: Props) {
  const layout = useMemo(() => layoutTree(result), [result])
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragging = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // auto-fit on first render / algorithm change
  useEffect(() => {
    setZoom(1); setPan({ x: 0, y: 0 })
    // center the root horizontally
    const root = layout.get(result.rootCallId)
    if (root && containerRef.current) {
      const w = containerRef.current.clientWidth
      setPan({ x: w / 2 - root.x - NODE_W / 2, y: 24 })
    }
  }, [result, layout])

  const maxX = useMemo(() => Math.max(...[...layout.values()].map((l) => l.x)) + NODE_W, [layout])
  const maxY = useMemo(() => Math.max(...[...layout.values()].map((l) => l.y)) + NODE_H, [layout])

  const ancestors = useMemo(() => {
    if (selectedCallId == null) return new Set<number>()
    const s = new Set<number>()
    let cur: number | null = selectedCallId
    while (cur != null) { s.add(cur); cur = result.frames.get(cur)?.parentCallId ?? null }
    return s
  }, [selectedCallId, result])

  const descendants = useMemo(() => {
    if (selectedCallId == null) return new Set<number>()
    const s = new Set<number>()
    const walk = (id: number) => { s.add(id); for (const c of result.frames.get(id)!.childrenCallIds) walk(c) }
    walk(selectedCallId)
    return s
  }, [selectedCallId, result])

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = -e.deltaY * 0.001
    setZoom((z) => Math.max(0.2, Math.min(2.5, z + delta)))
  }
  const onDown = (e: React.MouseEvent) => {
    dragging.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y }
  }
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return
      setPan({ x: dragging.current.px + (e.clientX - dragging.current.x), y: dragging.current.py + (e.clientY - dragging.current.y) })
    }
    const onUp = () => { dragging.current = null }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  const visibleIds = useMemo(() => {
    const ids: number[] = []
    for (const [id, lay] of layout) {
      const enterIdx = engine.getFrameEnter(id) ?? 0
      if (enterIdx <= eventIndex) ids.push(id)
    }
    return ids
  }, [layout, engine, eventIndex])

  const justEntered = useMemo(() => {
    if (eventIndex < 0) return null
    const ev = result.events[eventIndex]
    return ev?.type === 'ENTER_CALL' ? ev.callId : null
  }, [eventIndex, result])

  const dsName = algorithmId === 'subsequence' ? 'vec' : algorithmId === 'permute' ? 'nums' : 'ds'
  const idxName = algorithmId === 'subsequence' ? 'idx' : algorithmId === 'permute' ? 'index' : 'ind'

  return (
    <div className="relative h-full bg-[var(--panel-2)] rounded-lg overflow-hidden" ref={containerRef}>
      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1 bg-[var(--panel)] border border-[var(--border)] rounded-lg p-1">
        <button className="btn btn-ghost !px-2 !py-1" onClick={() => setZoom((z) => Math.min(2.5, z + 0.2))} aria-label="Zoom in">＋</button>
        <button className="btn btn-ghost !px-2 !py-1" onClick={() => setZoom((z) => Math.max(0.2, z - 0.2))} aria-label="Zoom out">－</button>
        <button className="btn btn-ghost !px-2 !py-1" onClick={() => { setZoom(1); const r = layout.get(result.rootCallId); if (r && containerRef.current) setPan({ x: containerRef.current.clientWidth / 2 - r.x - NODE_W / 2, y: 24 }) }} aria-label="Reset view">⤢</button>
      </div>
      <div className="absolute bottom-2 left-2 z-10 bg-[var(--panel)] border border-[var(--border)] rounded-lg px-2 py-1 text-[10px] text-[var(--text-dim)]">
        scroll = zoom · drag = pan · click node = inspect · {visibleIds.length} / {result.totalCalls} nodes shown
      </div>
      <div
        className="w-full h-full cursor-grab active:cursor-grabbing"
        onWheel={onWheel}
        onMouseDown={onDown}
      >
        <svg width="100%" height="100%" style={{ touchAction: 'none' }}>
          <g transform={`translate(${pan.x},${pan.y}) scale(${zoom})`}>
            {/* edges */}
            {visibleIds.map((id) => {
              const lay = layout.get(id)!
              if (lay.parentX == null) return null
              const frame = result.frames.get(id)!
              const isHi = (selectedCallId != null && (ancestors.has(id) || descendants.has(id)))
              const onPath = selectedCallId != null && ancestors.has(id)
              const midY = (lay.parentY! + lay.y) / 2
              const d = `M ${lay.parentX! + NODE_W / 2} ${lay.parentY!} C ${lay.parentX! + NODE_W / 2} ${midY}, ${lay.x + NODE_W / 2} ${midY}, ${lay.x + NODE_W / 2} ${lay.y}`
              const color = decisionColor[frame.decisionKind] || 'var(--border)'
              return (
                <path key={`e${id}`} d={d} fill="none"
                  stroke={isHi ? color : 'var(--border)'}
                  strokeWidth={onPath ? 2.5 : isHi ? 1.8 : 1.2}
                  strokeOpacity={isHi ? 1 : 0.55}
                  className="edge-line"
                  markerEnd={undefined}
                />
              )
            })}
            {/* nodes */}
            {visibleIds.map((id) => {
              const lay = layout.get(id)!
              const frame = result.frames.get(id)!
              const isCurrent = id === currentCallId
              const isSelected = id === selectedCallId
              const isCompare = id === compareCallId
              const isJust = id === justEntered
              const status = engine.statusAt(id, eventIndex)
              const onPath = selectedCallId != null && (ancestors.has(id) || descendants.has(id))
              const dim = selectedCallId != null && !onPath
              const dc = decisionColor[frame.decisionKind] || 'var(--text-dim)'
              const sb = status === 'active' ? 'var(--accent)' : statusBorder[frame.status] || 'var(--border)'
              return (
                <g key={`n${id}`} transform={`translate(${lay.x},${lay.y})`} className="tree-node"
                  style={{ opacity: dim ? 0.32 : 1, cursor: 'pointer' }}
                  onClick={(e) => { e.stopPropagation(); if (e.shiftKey) onCompare(id); else onSelect(id) }}
                >
                  <rect width={NODE_W} height={NODE_H} rx={8}
                    fill={isCurrent ? 'var(--accent-soft)' : isSelected ? 'var(--panel-2)' : 'var(--panel)'}
                    stroke={isSelected ? 'var(--accent)' : sb}
                    strokeWidth={isSelected ? 2.5 : isCurrent ? 2 : 1.2}
                    filter={isJust ? 'drop-shadow(0 0 0 #59a3ff)' : undefined}
                  />
                  {isCompare && <rect x={-4} y={-4} width={NODE_W + 8} height={NODE_H + 8} rx={10} fill="none" stroke="var(--success)" strokeWidth={2} strokeDasharray="4 3" />}
                  <rect width={NODE_W} height={4} rx={2} fill={dc} />
                  <text x={8} y={20} className="font-mono" fontSize="10.5" fill="var(--text)" fontWeight="600">
                    #{id} · d{frame.depth}
                  </text>
                  <text x={8} y={36} className="font-mono" fontSize="10" fill="var(--text-dim)">
                    {idxName}={fmt(frame.params[idxName] ?? frame.params.ind ?? frame.params.index)}
                    {frame.params.target != null && ` · t=${fmt(frame.params.target)}`}
                    {frame.locals.s != null && ` · s=${fmt(frame.locals.s)}`}
                  </text>
                  <text x={8} y={50} className="font-mono" fontSize="10" fill="var(--text)">
                    {dsName}={fmt(frame.ds)}
                  </text>
                  {frame.decisionKind !== 'root' && (
                    <text x={NODE_W / 2} y={-6} textAnchor="middle" fontSize="9.5" fontWeight="600" fill={dc}>
                      {frame.decisionLabel}
                    </text>
                  )}
                  {(status === 'leaf-success') && <circle cx={NODE_W - 8} cy={12} r={4} fill="var(--success)" />}
                  {status === 'leaf-fail' && <circle cx={NODE_W - 8} cy={12} r={4} fill="var(--fail)" />}
                  {status === 'active' && <circle cx={NODE_W - 8} cy={12} r={4} fill="var(--accent)"><animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" /></circle>}
                </g>
              )
            })}
          </g>
        </svg>
      </div>
    </div>
  )
}
