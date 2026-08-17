import { useEffect, useState } from 'react'
import type { AlgorithmDef } from '../../sim/types.ts'
import { useSimController } from '../../lib/useSimController.ts'
import { LESSONS } from '../../lessons/lessons.ts'
import CodeViewer from './CodeViewer.tsx'
import CallStack from './CallStack.tsx'
import VariableInspector from './VariableInspector.tsx'
import RecursionTree from './RecursionTree.tsx'
import ExecutionTimeline from './ExecutionTimeline.tsx'
import OutputPanel from './OutputPanel.tsx'
import ExplanationPanel from './ExplanationPanel.tsx'
import BacktrackingPanel from './BacktrackingPanel.tsx'
import CompareStates from './CompareStates.tsx'
import QuestionPanel from './QuestionPanel.tsx'
import BuildTreePanel from './BuildTreePanel.tsx'
import ComplexityExplorer from './ComplexityExplorer.tsx'
import InputEditor from './InputEditor.tsx'
import Controls from './Controls.tsx'
import Tabs from './Tabs.tsx'

interface Props {
  algorithm: AlgorithmDef
}

type LeftTab = 'lesson' | 'code'
type RightTab = 'variables' | 'callstack' | 'timeline' | 'output' | 'compare' | 'backtrack' | 'complexity'
type BottomTab = 'explain' | 'quiz' | 'buildtree' | 'input'

export default function LessonView({ algorithm }: Props) {
  const sim = useSimController(algorithm, algorithm.defaultInput)
  const [leftTab, setLeftTab] = useState<LeftTab>('code')
  const [rightTab, setRightTab] = useState<RightTab>('variables')
  const [bottomTab, setBottomTab] = useState<BottomTab>('explain')
  const [nForComplexity, setNForComplexity] = useState(3)

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.key === 'ArrowRight') { e.preventDefault(); sim.stepForward() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); sim.stepBackward() }
      else if (e.key === ' ') { e.preventDefault(); sim.isPlaying ? sim.pause() : sim.run() }
      else if (e.key === 'r' || e.key === 'R') { sim.reset() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sim])

  const snapshot = sim.snapshot
  const result = sim.result
  const engine = sim.engine
  const lesson = LESSONS[algorithm.id]

  const currentFrame = snapshot && result ? result.frames.get(snapshot.currentCallId) ?? null : null
  const selectedFrame = snapshot && result && sim.selectedCallId != null ? result.frames.get(sim.selectedCallId) ?? null : currentFrame
  const parentFrame = selectedFrame && selectedFrame.parentCallId != null ? result?.frames.get(selectedFrame.parentCallId) ?? null : null
  const compareFrame = sim.compareCallId != null && result ? result.frames.get(sim.compareCallId) ?? null : null

  if (!result || !engine) {
    return (
      <div className="flex-1 p-6">
        {sim.error && <div className="panel p-4 text-[var(--fail)] text-sm">{sim.error}</div>}
        <div className="text-[var(--text-dim)] text-sm">Configure an input to begin.</div>
      </div>
    )
  }

  const stackFrames = snapshot!.visibleCallIds.map((id) => result.frames.get(id)!).filter(Boolean)
  const activeLine = snapshot!.lastEvent?.codeLine ?? null
  const atStart = sim.eventIndex < 0
  const atEnd = sim.eventIndex >= engine.totalEvents() - 1

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-2 p-2 lg:p-3">
      {/* Controls bar */}
      <div className="panel px-3 py-2 shrink-0">
        <Controls
          isPlaying={sim.isPlaying} atStart={atStart} atEnd={atEnd}
          eventIndex={sim.eventIndex} total={engine.totalEvents()}
          speed={sim.speed}
          onRun={sim.run} onPause={sim.pause} onReset={sim.reset}
          onStepFwd={sim.stepForward} onStepBack={sim.stepBackward}
          onJumpEnd={() => sim.jumpTo(engine.totalEvents() - 1)}
          onJumpStart={() => sim.jumpTo(-1)}
          onSpeed={sim.setSpeed}
        />
        {sim.error && <div className="mt-2 text-[12px] text-[var(--skip)]">{sim.error}</div>}
      </div>

      {/* Main grid: left (code/lesson) | center (tree) | right (inspector tabs) */}
      <div className="grid gap-2 flex-1 min-h-0 grid-cols-1 lg:grid-cols-[320px_1fr_340px] xl:grid-cols-[360px_1fr_380px]">
        {/* LEFT */}
        <div className="panel min-h-0 flex flex-col overflow-hidden">
          <Tabs
            active={leftTab} onChange={(k) => setLeftTab(k as LeftTab)}
            tabs={[{ key: 'code', label: 'Code' }, { key: 'lesson', label: 'Lesson' }]}
          >
            {leftTab === 'code' ? (
              <CodeViewer algorithm={algorithm} activeLine={activeLine} />
            ) : (
              <LessonStages algorithm={algorithm} />
            )}
          </Tabs>
        </div>

        {/* CENTER */}
        <div className="panel min-h-0 flex flex-col overflow-hidden relative">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--border)] shrink-0">
            <span className="h-title">Recursion Tree</span>
            <div className="flex items-center gap-2 text-[11px] text-[var(--text-dim)]">
              {sim.selectedCallId != null && (
                <>
                  <span>selected: #{sim.selectedCallId}</span>
                  <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => sim.traceFromCall(sim.selectedCallId!)}>Trace from here</button>
                  <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => sim.toggleCompare(sim.selectedCallId!)}>
                    {sim.compareCallId === sim.selectedCallId ? 'Uncompare' : 'Compare with…'}
                  </button>
                  <button className="btn btn-ghost !px-2 !py-0.5 !text-[11px]" onClick={() => sim.selectCall(null)}>Clear</button>
                </>
              )}
              {sim.compareCallId != null && <span className="chip" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>compare: #{sim.compareCallId}</span>}
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <RecursionTree
              result={result} engine={engine} eventIndex={sim.eventIndex}
              currentCallId={snapshot!.currentCallId}
              selectedCallId={sim.selectedCallId} compareCallId={sim.compareCallId}
              onSelect={sim.selectCall} onCompare={sim.toggleCompare}
              algorithmId={algorithm.id}
            />
          </div>
        </div>

        {/* RIGHT */}
        <div className="panel min-h-0 flex flex-col overflow-hidden">
          <Tabs
            active={rightTab} onChange={(k) => setRightTab(k as RightTab)}
            tabs={[
              { key: 'variables', label: 'Variables' },
              { key: 'callstack', label: 'Call Stack', count: stackFrames.length },
              { key: 'timeline', label: 'Trace', count: engine.totalEvents() },
              { key: 'output', label: 'Output', count: snapshot!.outputs.length },
              { key: 'compare', label: 'Compare' },
              { key: 'backtrack', label: 'Backtrack' },
              { key: 'complexity', label: 'Complexity' },
            ]}
          >
            {rightTab === 'variables' && (
              <VariableInspector frame={selectedFrame ?? currentFrame} algorithmId={algorithm.id} />
            )}
            {rightTab === 'callstack' && (
              <CallStack stack={stackFrames} currentCallId={snapshot!.currentCallId} onSelect={sim.selectCall} algorithmId={algorithm.id} />
            )}
            {rightTab === 'timeline' && (
              <ExecutionTimeline events={result.events} currentIndex={sim.eventIndex} onJump={sim.jumpTo} />
            )}
            {rightTab === 'output' && (
              <OutputPanel outputs={snapshot!.outputs} totalExpected={result.outputs.length} />
            )}
            {rightTab === 'compare' && (
              <CompareStates result={result} callA={selectedFrame} callB={compareFrame} algorithmId={algorithm.id} />
            )}
            {rightTab === 'backtrack' && (
              <BacktrackingPanel snapshot={snapshot} result={result} algorithmId={algorithm.id} />
            )}
            {rightTab === 'complexity' && (
              <ComplexityExplorer algorithmId={algorithm.id} inputN={nForComplexity} onSetN={setNForComplexity} />
            )}
          </Tabs>
        </div>
      </div>

      {/* BOTTOM: explanation / quiz / buildtree / input */}
      <div className="panel min-h-0 h-[200px] shrink-0 flex flex-col overflow-hidden">
        <Tabs
          active={bottomTab} onChange={(k) => setBottomTab(k as BottomTab)}
          tabs={[
            { key: 'explain', label: 'Why this call?' },
            { key: 'quiz', label: 'What happens next?' },
            { key: 'buildtree', label: 'Draw the tree' },
            { key: 'input', label: 'Input' },
          ]}
        >
          {bottomTab === 'explain' && (
            <ExplanationPanel snapshot={snapshot} currentFrame={selectedFrame ?? currentFrame} parentFrame={parentFrame} event={snapshot!.lastEvent} algorithmId={algorithm.id} />
          )}
          {bottomTab === 'quiz' && (
            <QuestionPanel result={result} snapshot={snapshot} eventIndex={sim.eventIndex} />
          )}
          {bottomTab === 'buildtree' && (
            <BuildTreePanel result={result} />
          )}
          {bottomTab === 'input' && (
            <InputEditor algorithm={algorithm} input={sim.input} onApply={sim.setInput} onSimulate={() => sim.jumpTo(-1)} />
          )}
        </Tabs>
      </div>
    </div>
  )
}

function LessonStages({ algorithm }: { algorithm: AlgorithmDef }) {
  const lesson = LESSONS[algorithm.id]
  return (
    <div className="h-full overflow-auto scroll-thin p-3">
      <div className="text-base font-bold text-[var(--text)] mb-1">{algorithm.number}. {algorithm.name}</div>
      <div className="text-[12.5px] text-[var(--text-dim)] mb-4">{algorithm.tagline}</div>
      <ol className="relative">
        {lesson.stages.map((s, i) => (
          <li key={s.key} className="relative pl-6 pb-4 last:pb-0">
            {i < lesson.stages.length - 1 && <span className="absolute left-[7px] top-3 bottom-0 w-px bg-[var(--border)]" />}
            <span className="absolute left-0 top-0.5 w-3.5 h-3.5 rounded-full bg-[var(--accent)] border-2 border-[var(--panel)]" />
            <div className="font-semibold text-[var(--text)] text-[13px] mb-0.5">{s.title}</div>
            <div className="text-[12.5px] text-[var(--text-dim)] leading-relaxed">{s.body}</div>
          </li>
        ))}
      </ol>
      <div className="mt-3 border-t border-[var(--border)] pt-3">
        <div className="h-title mb-2">Practice</div>
        {lesson.practice.map((p, i) => (
          <details key={i} className="mb-2 rounded-lg border border-[var(--border)] bg-[var(--panel-2)] px-3 py-2">
            <summary className="cursor-pointer text-[12.5px] text-[var(--text)] font-medium">Q{i + 1}. {p.q}</summary>
            <div className="mt-1.5 text-[12px] text-[var(--text-dim)]">{p.a}</div>
          </details>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {algorithm.concepts.map((c) => (
          <span key={c} className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{c}</span>
        ))}
      </div>
    </div>
  )
}
