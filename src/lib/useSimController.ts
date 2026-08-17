import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AlgorithmDef, AlgorithmInput, SimulationResult } from '../sim/types.ts'
import { SnapshotEngine } from '../sim/snapshot.ts'
import type { SimSnapshot } from '../sim/types.ts'

export interface SimState {
  algorithm: AlgorithmDef
  input: AlgorithmInput
  result: SimulationResult | null
  engine: SnapshotEngine | null
  eventIndex: number
  snapshot: SimSnapshot | null
  isPlaying: boolean
  speed: number            // events per second
  selectedCallId: number | null
  compareCallId: number | null
  error: string | null
  // modes
  quizActive: boolean
  buildTreeActive: boolean
}

export interface SimController extends SimState {
  setInput: (i: AlgorithmInput) => void
  run: () => void
  pause: () => void
  reset: () => void
  stepForward: () => void
  stepBackward: () => void
  jumpTo: (idx: number) => void
  setSpeed: (s: number) => void
  selectCall: (id: number | null) => void
  toggleCompare: (id: number) => void
  setQuiz: (on: boolean) => void
  setBuildTree: (on: boolean) => void
  traceFromCall: (id: number) => void
}

export function useSimController(algorithm: AlgorithmDef, initialInput: AlgorithmInput): SimController {
  const [input, setInputState] = useState<AlgorithmInput>(initialInput)
  const [result, setResult] = useState<SimulationResult | null>(null)
  const [engine, setEngine] = useState<SnapshotEngine | null>(null)
  const [eventIndex, setEventIndex] = useState(-1)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(4)
  const [selectedCallId, setSelectedCallId] = useState<number | null>(null)
  const [compareCallId, setCompareCallId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [quizActive, setQuiz] = useState(false)
  const [buildTreeActive, setBuildTree] = useState(false)
  const timerRef = useRef<number | null>(null)

  // run simulation
  const simulate = useCallback((algo: AlgorithmDef, inp: AlgorithmInput) => {
    try {
      setError(null)
      const est = algo.estimateCalls(inp)
      if (est > 60000) {
        setError(`This input would create ~${est.toLocaleString()} calls — too large for the browser. Please use a smaller input.`)
        setResult(null)
        setEngine(null)
        return
      }
      if (est > 12000) {
        setError(`Warning: this input creates ~${est.toLocaleString()} calls. It will run but the tree may be slow to render.`)
      }
      const res = algo.simulate(inp)
      setResult(res)
      setEngine(new SnapshotEngine(res))
      setEventIndex(-1)
      setSelectedCallId(null)
      setCompareCallId(null)
      setIsPlaying(false)
    } catch (e: any) {
      setError(e?.message ?? 'Simulation failed.')
      setResult(null)
      setEngine(null)
    }
  }, [])

  // initial + algorithm change
  useEffect(() => {
    simulate(algorithm, input)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algorithm])

  const setInput = useCallback((i: AlgorithmInput) => {
    setInputState(i)
    simulate(algorithm, i)
  }, [algorithm, simulate])

  const snapshot = useMemo(() => {
    if (!engine || !result) return null
    return engine.snapshot(eventIndex)
  }, [engine, result, eventIndex])

  // auto-select current call if nothing selected (keep up with run)
  useEffect(() => {
    if (snapshot && selectedCallId == null && snapshot.currentCallId != null) {
      // do not auto-select during run to avoid jitter; only when stepping manually handled in UI
    }
  }, [snapshot, selectedCallId])

  const total = engine?.totalEvents() ?? 0

  const stepForward = useCallback(() => {
    setEventIndex((i) => Math.min(i + 1, total - 1))
  }, [total])

  const stepBackward = useCallback(() => {
    setEventIndex((i) => Math.max(i - 1, -1))
  }, [])

  const jumpTo = useCallback((idx: number) => {
    setEventIndex(Math.max(-1, Math.min(idx, total - 1)))
  }, [total])

  const run = useCallback(() => {
    if (eventIndex >= total - 1) setEventIndex(-1)
    setIsPlaying(true)
  }, [eventIndex, total])

  const pause = useCallback(() => setIsPlaying(false), [])

  const reset = useCallback(() => {
    setIsPlaying(false)
    setEventIndex(-1)
    setSelectedCallId(null)
    setCompareCallId(null)
  }, [])

  // play loop
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
      return
    }
    if (eventIndex >= total - 1) { setIsPlaying(false); return }
    const interval = 1000 / speed
    timerRef.current = window.setInterval(() => {
      setEventIndex((i) => {
        if (i >= total - 1) { if (timerRef.current) clearInterval(timerRef.current); return i }
        return i + 1
      })
    }, interval)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [isPlaying, speed, total, eventIndex])

  const selectCall = useCallback((id: number | null) => setSelectedCallId(id), [])
  const toggleCompare = useCallback((id: number) => {
    setCompareCallId((c) => (c === id ? null : id))
  }, [])
  const traceFromCall = useCallback((id: number) => {
    if (!engine || !result) return
    // jump to the ENTER_CALL event of this frame
    const ev = result.events.find((e) => e.type === 'ENTER_CALL' && e.callId === id)
    if (ev) jumpTo(ev.id)
    setSelectedCallId(id)
  }, [engine, result, jumpTo])

  return {
    algorithm, input, result, engine, eventIndex, snapshot,
    isPlaying, speed, selectedCallId, compareCallId, error,
    quizActive, buildTreeActive,
    setInput, run, pause, reset, stepForward, stepBackward, jumpTo, setSpeed,
    selectCall, toggleCompare, setQuiz: setQuiz, setBuildTree: setBuildTree,
    traceFromCall,
  }
}
