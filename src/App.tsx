import { useEffect, useState } from 'react'
import { ALGORITHMS } from './sim/registry.ts'
import { useTheme } from './lib/useTheme.ts'
import Dashboard from './components/Dashboard.tsx'
import LessonView from './components/lesson/LessonView.tsx'
import CompareView from './components/lesson/CompareView.tsx'

type View = { kind: 'home' } | { kind: 'lesson'; id: string } | { kind: 'compare' }

const STORAGE = 'rl-progress'

export default function App() {
  const [theme, toggleTheme] = useTheme()
  const [view, setView] = useState<View>({ kind: 'home' })
  const [completed, setCompleted] = useState<number>(() => {
    const raw = localStorage.getItem(STORAGE)
    return raw ? parseInt(raw) : 1
  })

  useEffect(() => {
    // scroll to top on view change
    const el = document.getElementById('main-scroll')
    if (el) el.scrollTop = 0
  }, [view])

  function openLesson(id: string) {
    setView({ kind: 'lesson', id })
  }
  function markComplete(num: number) {
    setCompleted((c) => {
      const nv = Math.max(c, num + 1)
      localStorage.setItem(STORAGE, String(nv))
      return nv
    })
  }

  const algo = view.kind === 'lesson' ? ALGORITHMS.find((a) => a.id === view.id)! : null

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text)]">
      {/* Top bar */}
      <header className="shrink-0 border-b border-[var(--border)] bg-[var(--panel)]">
        <div className="flex items-center gap-3 px-3 lg:px-4 h-12">
          <button className="flex items-center gap-2 group" onClick={() => setView({ kind: 'home' })} aria-label="Recursion Lab home">
            <svg width="22" height="22" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="var(--accent)"/><g fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"><circle cx="16" cy="7" r="2.4" fill="#fff" stroke="none"/><circle cx="8" cy="20" r="2.4" fill="#fff" stroke="none"/><circle cx="24" cy="20" r="2.4" fill="#fff" stroke="none"/><path d="M16 9.4 L8 17.6 M16 9.4 L24 17.6"/></g></svg>
            <span className="font-extrabold text-[var(--text)] tracking-tight hidden sm:block">RECURSION LAB</span>
          </button>
          <span className="text-[var(--text-dim)] text-[11px] hidden md:block">Learn recursion by watching it execute</span>

          {/* lesson nav */}
          <nav className="flex items-center gap-0.5 ml-auto overflow-x-auto scroll-thin">
            {ALGORITHMS.map((a) => {
              const active = view.kind === 'lesson' && view.id === a.id
              const unlocked = a.number <= completed
              return (
                <button
                  key={a.id}
                  onClick={() => openLesson(a.id)}
                  title={`${a.number}. ${a.name}`}
                  className={`px-2 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${active ? 'bg-[var(--accent)] text-white' : unlocked ? 'text-[var(--text)] hover:bg-[var(--panel-2)]' : 'text-[var(--text-dim)] hover:bg-[var(--panel-2)]'}`}
                >
                  <span className="font-mono text-[var(--text-dim)] mr-1">{String(a.number).padStart(2, '0')}</span>
                  <span className="hidden lg:inline">{a.shortName}</span>
                </button>
              )
            })}
            <button
              onClick={() => setView({ kind: 'compare' })}
              className={`ml-1 px-2 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${view.kind === 'compare' ? 'bg-[var(--accent)] text-white' : 'text-[var(--text)] hover:bg-[var(--panel-2)]'}`}
            >
              ⇄ Compare
            </button>
          </nav>

          <button
            onClick={toggleTheme}
            className="btn btn-ghost !px-2 ml-1"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </header>

      {/* Main */}
      <main id="main-scroll" className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {view.kind === 'home' && (
          <Dashboard onComplete={completed} onOpenAlgorithm={openLesson} onOpenCompare={() => setView({ kind: 'compare' })} />
        )}
        {view.kind === 'compare' && (
          <CompareView onOpenAlgorithm={openLesson} />
        )}
        {view.kind === 'lesson' && algo && (
          <>
            <LessonView algorithm={algo} />
            <div className="px-3 pb-2 shrink-0 flex items-center justify-between text-[11px] text-[var(--text-dim)]">
              <div className="flex items-center gap-2">
                <span className="font-mono">{algo.number}/6</span>
                {algo.number > 1 && <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => openLesson(ALGORITHMS[algo.number - 2].id)}>← {ALGORITHMS[algo.number - 2].shortName}</button>}
                {algo.number < 6 && <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => { openLesson(ALGORITHMS[algo.number].id) }}>{ALGORITHMS[algo.number].shortName} →</button>}
              </div>
              <div>
                <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => markComplete(algo.number)}>Mark complete ✓</button>
                <span className="ml-2">keyboard: ←/→ step · space play/pause · R reset</span>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
