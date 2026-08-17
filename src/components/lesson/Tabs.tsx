import { useEffect, useRef, type ReactNode } from 'react'

interface Tab {
  key: string
  label: string
  count?: number
}

interface Props {
  tabs: Tab[]
  active: string
  onChange: (key: string) => void
  children: ReactNode
}

export default function Tabs({ tabs, active, onChange, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector(`[data-tab="${active}"]`)
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])
  return (
    <div className="flex flex-col h-full">
      <div ref={ref} className="flex gap-1 overflow-x-auto scroll-thin px-1 pt-1 border-b border-[var(--border)] shrink-0">
        {tabs.map((t) => (
          <button
            key={t.key} data-tab={t.key}
            onClick={() => onChange(t.key)}
            className={`px-3 py-1.5 text-[12.5px] font-medium rounded-t-lg whitespace-nowrap border-b-2 transition-colors ${active === t.key ? 'border-[var(--accent)] text-[var(--text)] bg-[var(--panel)]' : 'border-transparent text-[var(--text-dim)] hover:text-[var(--text)]'}`}
          >
            {t.label}{t.count != null && <span className="ml-1 text-[10px] text-[var(--text-dim)]">{t.count}</span>}
          </button>
        ))}
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
    </div>
  )
}
