import type {
  AlgorithmInput, CallFrame, ExecutionEvent, OutputEntry,
  SimulationResult, ScalarValue, Vars,
} from './types.ts'

// A builder that algorithm simulators drive to produce a full SimulationResult.
// It records immutable call frames and a flat list of execution events in DFS order.
export class SimBuilder {
  frames = new Map<number, CallFrame>()
  events: ExecutionEvent[] = []
  outputs: OutputEntry[] = []
  stack: number[] = []          // callIds on the call stack
  private nextId = 0
  private nextEvent = 0
  private nextOutput = 0
  maxDepth = 0

  constructor(public algorithmId: string, public input: any) {}

  get currentFrame(): CallFrame {
    return this.frames.get(this.stack[this.stack.length - 1])!
  }

  enterCall(opts: {
    parentCallId: number | null
    functionName: string
    params: Vars
    locals: Vars
    ds: number[]
    decisionLabel: string
    decisionKind: CallFrame['decisionKind']
    codeLine: number
  }): number {
    const id = this.nextId++
    const depth = opts.parentCallId == null ? 0 : this.frames.get(opts.parentCallId)!.depth + 1
    const frame: CallFrame = {
      callId: id,
      parentCallId: opts.parentCallId,
      functionName: opts.functionName,
      depth,
      params: opts.params,
      locals: opts.locals,
      ds: opts.ds,
      status: 'active',
      decisionLabel: opts.decisionLabel,
      decisionKind: opts.decisionKind,
      childrenCallIds: [],
      codeLine: opts.codeLine,
    }
    this.frames.set(id, frame)
    if (opts.parentCallId != null) this.frames.get(opts.parentCallId)!.childrenCallIds.push(id)
    this.stack.push(id)
    if (depth > this.maxDepth) this.maxDepth = depth
    this.emit({
      type: 'ENTER_CALL',
      description: `ENTER ${opts.functionName}(${this.describeParams(opts.params)})`,
      explanation: this.explainEnter(opts, depth),
      codeLine: opts.codeLine,
    })
    return id
  }

  private describeParams(params: Vars): string {
    return Object.entries(params).map(([k, v]) => `${k}=${fmt(v)}`).join(', ')
  }

  private explainEnter(_opts: any, depth: number): string {
    return `Entered a new call at depth ${depth}.`
  }

  emit(opts: {
    type: ExecutionEvent['type']
    description: string
    explanation: string
    codeLine: number
    decision?: { label: string; kind: CallFrame['decisionKind'] }
  }) {
    const callId = this.currentFrame.callId
    const ev: ExecutionEvent = {
      id: this.nextEvent++,
      type: opts.type,
      description: opts.description,
      explanation: opts.explanation,
      callId,
      depth: this.currentFrame.depth,
      codeLine: opts.codeLine,
      decision: opts.decision,
    }
    this.events.push(ev)
    this.currentFrame.codeLine = opts.codeLine
    return ev
  }

  setLocal(name: string, value: ScalarValue) {
    this.currentFrame.locals[name] = value
  }
  setDS(ds: number[]) {
    this.currentFrame.ds = ds
  }
  setCodeLine(line: number) {
    this.currentFrame.codeLine = line
  }
  setOutcome(outcome: string) {
    this.currentFrame.outcome = outcome
  }

  output(values: number[], kind: 'output' | 'success' = 'output', label?: string) {
    const entry: OutputEntry = {
      index: this.nextOutput++,
      callId: this.currentFrame.callId,
      kind,
      values: [...values],
      label: label ?? `[${values.join(', ')}]`,
    }
    this.outputs.push(entry)
    this.emit({
      type: kind === 'success' ? 'SUCCESS' : 'OUTPUT',
      description: `${kind === 'success' ? 'SAVE' : 'PRINT'} ${entry.label}`,
      explanation: kind === 'success'
        ? `Base case reached with a valid solution; the current data structure ${entry.label} is saved as a result.`
        : `Base case reached. The current data structure ${entry.label} is printed as output, following the algorithm's DFS traversal order.`,
      codeLine: this.currentFrame.codeLine,
    })
    return entry
  }

  // pop the current frame off the call stack and mark it returned
  returnFrom(status: CallFrame['status'] = 'returned', codeLine?: number) {
    const frame = this.currentFrame
    frame.status = status
    if (codeLine != null) frame.codeLine = codeLine
    this.emit({
      type: 'RETURN',
      description: `RETURN from ${frame.functionName} (depth ${frame.depth})`,
      explanation: status === 'leaf-success'
        ? `This call produced a result and is now returning to its caller.`
        : status === 'leaf-fail'
        ? `This call could not produce a result (base case without a valid solution). It returns to its caller so the previous frame can try the next choice.`
        : status === 'pruned'
        ? `This branch is pruned and returns early without exploring further.`
        : `This call finishes and returns control to the caller. After it returns, the caller will undo the choice that created this call (backtracking), then try the next option.`,
      codeLine: codeLine ?? frame.codeLine,
    })
    this.stack.pop()
  }

  child(parent: number): CallFrame { return this.frames.get(parent)! }

  finish(): SimulationResult {
    return {
      frames: this.frames,
      rootCallId: 0,
      events: this.events,
      outputs: this.outputs,
      totalCalls: this.frames.size,
      maxDepth: this.maxDepth,
      meta: { algorithmId: this.algorithmId, input: this.input },
    }
  }
}

export function fmt(v: ScalarValue): string {
  if (Array.isArray(v)) return `[${(v as number[]).join(', ')}]`
  if (v === null) return '∅'
  return String(v)
}

export function arrEq(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i])
}
