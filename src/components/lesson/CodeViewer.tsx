import { useMemo } from 'react'
import type { AlgorithmDef } from '../../sim/types.ts'

interface Props {
  algorithm: AlgorithmDef
  activeLine: number | null
  // optionally highlight a secondary line (e.g. upcoming)
  secondaryLine?: number | null
}

// Minimal C++ token tinting — keywords, types, comments, strings, numbers.
const KEYWORDS = new Set([
  'void', 'int', 'bool', 'char', 'double', 'float', 'long', 'short', 'unsigned',
  'const', 'return', 'if', 'else', 'for', 'while', 'break', 'continue',
  'class', 'public', 'private', 'protected', 'struct', 'namespace', 'using',
  'vector', 'auto', 'true', 'false', 'nullptr', 'size_t', 'swap', 'sort',
  'cout', 'endl', 'cin', 'push_back', 'pop_back', 'size', 'begin', 'end',
])
const TYPES = new Set(['vector', 'int', 'bool', 'char', 'auto', 'size_t', 'string'])

function tokenize(line: string): { t: string; c: string }[] {
  const out: { t: string; c: string }[] = []
  // comments
  const commentIdx = line.indexOf('//')
  let code = line, comment = ''
  if (commentIdx >= 0) { code = line.slice(0, commentIdx); comment = line.slice(commentIdx) }
  const re = /(#include\s*<[^>]*>)|("[^"]*")|(\b\d+\b)|([A-Za-z_][A-Za-z0-9_]*)|([{}();,<>&\[\]=+\-*/!.])/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(code)) !== null) {
    if (m.index > last) out.push({ t: code.slice(last, m.index), c: 'ws' })
    const tok = m[0]
    let cls = 'id'
    if (m[1]) cls = 'pre'
    else if (m[2]) cls = 'str'
    else if (m[3]) cls = 'num'
    else if (m[4]) {
      if (KEYWORDS.has(tok)) cls = TYPES.has(tok) ? 'type' : 'kw'
      else cls = 'id'
    } else cls = 'punct'
    out.push({ t: tok, c: cls })
  }
  if (last < code.length && out.length && out[out.length - 1].c === 'ws') {}
  out.push({ t: comment, c: 'cm' })
  return out
}

const color: Record<string, string> = {
  kw: 'text-[#ff7ab2]', type: 'text-[#67e0ff]', num: 'text-[#ffb86c]',
  str: 'text-[#9be88a]', cm: 'text-[var(--text-dim)] italic', pre: 'text-[#c9a0ff]',
  punct: 'text-[var(--text-dim)]', id: 'text-[var(--text)]', ws: '',
}

export default function CodeViewer({ algorithm, activeLine, secondaryLine }: Props) {
  const lines = algorithm.codeLines
  const tokens = useMemo(() => lines.map((l) => tokenize(l.text)), [lines])
  return (
    <div className="h-full overflow-auto scroll-thin font-mono text-[12.5px] leading-[1.55] bg-[var(--code-bg)] rounded-lg">
      <pre className="m-0 p-0">
        {lines.map((l, i) => {
          const isActive = l.line === activeLine
          const isSec = l.line === secondaryLine
          return (
            <div
              key={i}
              className={`code-line flex min-h-[1.55em] ${isActive ? 'bg-[var(--accent-soft)] border-l-2 border-[var(--accent)]' : isSec ? 'bg-[var(--panel-2)]/60' : 'border-l-2 border-transparent'}`}
            >
              <span className="select-none w-10 shrink-0 pr-3 text-right text-[var(--text-dim)]/60 tabular-nums">{l.line}</span>
              <code className="whitespace-pre pl-3 pr-4 flex-1">
                {tokens[i].map((tk, j) => (
                  <span key={j} className={color[tk.c] || ''}>{tk.t}</span>
                ))}
                {tokens[i].length === 0 || (tokens[i].length === 1 && tokens[i][0].c === 'cm' && tokens[i][0].t === '') ? '\u00A0' : null}
              </code>
            </div>
          )
        })}
      </pre>
    </div>
  )
}
