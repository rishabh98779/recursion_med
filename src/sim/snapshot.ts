import type {
  ExecutionEvent, SimSnapshot, SimulationResult, CallFrame,
} from './types.ts'

// Reconstruct an immutable snapshot of the simulation at a given event index.
// We do this by replaying frames from a precomputed "active stack per event".
//
// To make this efficient we precompute, for each event index, the set of frames
// that exist so far (for the recursion tree) and the active call stack.

interface FrameTimeline {
  // for each frame: event index at which it was entered and at which it returned
  entered: number[]
  returned: number[] | null  // null = still active at end (shouldn't happen)
}

export class SnapshotEngine {
  private frameEnter: Map<number, number> = new Map()      // callId -> event idx where entered
  private frameReturn: Map<number, number> = new Map()     // callId -> event idx where returned
  private outputAt: number[] = []                           // event index of each output emission

  constructor(public result: SimulationResult) {
    for (let i = 0; i < result.events.length; i++) {
      const ev = result.events[i]
      if (ev.type === 'ENTER_CALL') this.frameEnter.set(ev.callId, i)
      if (ev.type === 'RETURN') this.frameReturn.set(ev.callId, i)
    }
  }

  getFrameEnter(id: number): number | undefined { return this.frameEnter.get(id) }
  getFrameReturn(id: number): number | undefined { return this.frameReturn.get(id) }

  totalEvents(): number { return this.result.events.length }

  // which frames exist (created) by event index `idx` (inclusive)
  framesByIndex(idx: number): number[] {
    const ids: number[] = []
    for (const [id, enterIdx] of this.frameEnter) if (enterIdx <= idx) ids.push(id)
    return ids.sort((a, b) => a - b)
  }

  // active call stack at event index `idx` (inclusive)
  activeStack(idx: number): number[] {
    const stack: number[] = []
    for (const [id, enterIdx] of this.frameEnter) {
      if (enterIdx > idx) continue
      const ret = this.frameReturn.get(id)
      if (ret == null || ret > idx) stack.push(id)
    }
    return stack.sort((a, b) => {
      // deeper/later entered = higher in stack (later in array)
      return this.frameEnter.get(a)! - this.frameEnter.get(b)!
    })
  }

  // outputs emitted up to and including event idx
  outputsByIndex(idx: number) {
    return this.result.outputs.filter((o) => {
      // find event index of this output by callId + matching OUTPUT/SUCCESS event
      const ev = this.result.events.find((e, i) => i <= idx && (e.type === 'OUTPUT' || e.type === 'SUCCESS') && e.callId === o.callId && this.outputMatches(o, e, i))
      return !!ev
    })
  }

  private outputMatches(o: { values: number[]; label: string }, e: ExecutionEvent, i: number): boolean {
    // we don't store per-event output payload; match by description containing label
    return e.description.includes(o.label)
  }

  snapshot(idx: number): SimSnapshot {
    const clamped = Math.max(-1, Math.min(idx, this.result.events.length - 1))
    const visibleCallIds = clamped < 0 ? [] : this.activeStack(clamped)
    const currentCallId = visibleCallIds.length ? visibleCallIds[visibleCallIds.length - 1] : this.result.rootCallId
    // clone frames with their codeLine as of this event
    const frames = new Map<number, CallFrame>()
    for (const id of this.framesByIndex(clamped)) {
      const f = this.result.frames.get(id)!
      frames.set(id, { ...f })
    }
    // restore codeLine per frame: the codeLine at the moment of this event for the current frame
    if (clamped >= 0) {
      const ev = this.result.events[clamped]
      const cur = frames.get(ev.callId)
      if (cur) cur.codeLine = ev.codeLine
    }
    return {
      eventIndex: clamped,
      frames,
      visibleCallIds,
      currentCallId,
      outputs: clamped < 0 ? [] : this.replayOutputs(clamped),
      lastEvent: clamped < 0 ? null : this.result.events[clamped],
    }
  }

  // Reconstruct outputs by replaying events to idx; more robust than matching strings.
  private replayOutputs(idx: number) {
    const out: typeof this.result.outputs = []
    let outputCounter = 0
    for (let i = 0; i <= idx; i++) {
      const ev = this.result.events[i]
      if (ev.type === 'OUTPUT' || ev.type === 'SUCCESS') {
        const o = this.result.outputs[outputCounter]
        if (o) { out.push(o); outputCounter++ }
      }
    }
    return out
  }

  // is a frame returned by idx?
  isReturned(callId: number, idx: number): boolean {
    const r = this.frameReturn.get(callId)
    return r != null && r <= idx
  }

  // status of a frame as of idx
  statusAt(callId: number, idx: number): CallFrame['status'] | 'pending' {
    const enter = this.frameEnter.get(callId)
    if (enter == null || enter > idx) return 'pending'
    const r = this.frameReturn.get(callId)
    if (r == null || r > idx) return 'active'
    return this.result.frames.get(callId)!.status
  }
}
