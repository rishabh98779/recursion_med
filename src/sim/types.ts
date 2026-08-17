// Core type definitions for the recursion simulation engine.

export type EventKind =
  | 'ENTER_CALL'
  | 'CHECK_BASE_CASE'
  | 'BASE_CASE_HIT'
  | 'CHECK_CONDITION'
  | 'CONDITION_TRUE'
  | 'CONDITION_FALSE'
  | 'PUSH'
  | 'POP'
  | 'ADD_SUM'
  | 'SUBTRACT_SUM'
  | 'LOOP_ITERATION'
  | 'LOOP_END'
  | 'SKIP_DUPLICATE'
  | 'BREAK'
  | 'SWAP'
  | 'SWAP_BACK'
  | 'RECURSE'
  | 'RETURN'
  | 'OUTPUT'
  | 'SUCCESS'
  | 'FAILURE'
  | 'NOTE'

export type ScalarValue = number | number[] | string | boolean | null
export type Vars = Record<string, ScalarValue>

export interface CallFrame {
  callId: number
  parentCallId: number | null
  functionName: string
  depth: number
  params: Vars
  locals: Vars
  ds: number[]                 // the "current data structure" (vec / ds)
  status: 'active' | 'returned' | 'leaf-success' | 'leaf-fail' | 'pruned'
  decisionLabel: string        // edge label e.g. "TAKE 2", "DON'T TAKE", "SWAP(0,1)"
  decisionKind: 'take' | 'skip' | 'recurse' | 'swap' | 'root' | 'skip-dup' | 'prune' | 'continue'
  childrenCallIds: number[]
  outcome?: string             // e.g. "output: [1,2]" / "target==0 -> saved"
  codeLine: number             // 1-based line currently executing in this frame
}

export interface ExecutionEvent {
  id: number
  type: EventKind
  description: string          // timeline text
  explanation: string          // "Why this call?" long form
  callId: number               // the call this event belongs to
  depth: number
  codeLine: number             // 1-based line of code highlighted
  // decision that led to / happened in this event
  decision?: { label: string; kind: CallFrame['decisionKind'] }
}

export interface OutputEntry {
  index: number
  callId: number
  kind: 'output' | 'success'
  values: number[]
  label: string
}

export interface SimulationResult {
  frames: Map<number, CallFrame>
  rootCallId: number
  events: ExecutionEvent[]
  outputs: OutputEntry[]
  totalCalls: number
  maxDepth: number
  meta: { algorithmId: string; input: any }
}

export interface SimSnapshot {
  eventIndex: number
  frames: Map<number, CallFrame>
  visibleCallIds: number[]      // frames currently on the call stack (active)
  currentCallId: number
  outputs: OutputEntry[]
  lastEvent: ExecutionEvent | null
}

export interface AlgorithmInput {
  arr: number[]
  target?: number
}

export interface AlgorithmDef {
  id: string
  number: number
  name: string
  shortName: string
  tagline: string
  code: string
  codeLines: { text: string; line: number }[]  // numbered source for highlighting
  defaultInput: AlgorithmInput
  // function to run a full simulation deterministically
  simulate: (input: AlgorithmInput) => SimulationResult
  // estimate number of calls for input; used for warnings
  estimateCalls: (input: AlgorithmInput) => number
  // optional extra teaching content handled in lessons/
  concepts: string[]
}

// Helper to build numbered code lines from a source string.
export function toCodeLines(code: string): { text: string; line: number }[] {
  return code.replace(/\t/g, '  ').split('\n').map((text, i) => ({ text, line: i + 1 }))
}
