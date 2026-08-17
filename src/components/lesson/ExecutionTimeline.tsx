import { useEffect, useRef } from 'react'
import type { ExecutionEvent } from '../../sim/types.ts'

interface Props {
  events: ExecutionEvent[]
  currentIndex: number
  onJump: (idx: number) => void
}

const TYPE_COLOR: Record<string, string> = {
  ENTER_CALL: 'text-[var(--accent)]',
  CHECK_BASE_CASE: 'text-[var(--text-dim)]',
  BASE_CASE_HIT: 'text-[var(--success)]',
  CHECK_CONDITION: 'text-[var(--text-dim)]',
  CONDITION_TRUE: 'text-[var(--success)]',
  CONDITION_FALSE: 'text-[var(--fail)]',
  PUSH: 'text-[var(--take)]',
  POP: 'text-[var(--skip)]',
  ADD_SUM: 'text-[var(--take)]',
  SUBTRACT_SUM: 'text-[var(--skip)]',
  LOOP_ITERATION: 'text-[var(--accent)]',
  LOOP_END: 'text-[var(--text-dim)]',
  SKIP_DUPLICATE: 'text-[var(--skip)]',
  BREAK: 'text-[var(--fail)]',
  SWAP: 'text-[#c9a0ff]',
  SWAP_BACK: 'text-[var(--skip)]',
  RECURSE: 'text-[var(--accent)]',
  RETURN: 'text-[var(--text-dim)]',
  OUTPUT: 'text-[var(--success)]',
  SUCCESS: 'text-[var(--success)]',
  FAILURE: 'text-[var(--fail)]',
  NOTE: 'text-[var(--text-dim)]',
}

export default function ExecutionTimeline({ events, currentIndex, onJump }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector('[data-current="true"]') as HTMLElement | null
    el?.scrollIntoView({ block: 'nearest' })
  }, [currentIndex])
  return (
    <div ref={ref} className="h-full overflow-auto scroll-thin">
      {events.length === 0 && <div className="p-4 text-sm text-[var(--text-dim)]">No events yet.</div>}
      <ol className="font-mono text-[11.5px]">
        {events.map((e, i) => {
          const active = i === currentIndex
          const viewed = i <= currentIndex
          return (
            <li key={e.id}>
              <button
                data-current={active || undefined}
                onClick={() => onJump(i)}
                className={`w-full text-left flex gap-2 px-3 py-[3px] border-l-2 ${active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : viewed ? 'border-transparent hover:bg-[var(--panel-2)]' : 'border-transparent opacity-50 hover:opacity-100'}`}
              >
                <span className="text-[var(--text-dim)]/70 w-8 shrink-0 text-right tabular-nums">{i + 1}</span>
                <span className={`shrink-0 w-[110px] font-semibold ${TYPE_COLOR[e.type] ?? ''}`}>{e.type.replace(/_/g, ' ')}</span>
                <span className="text-[var(--text)] truncate">{e.description}</span>
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
