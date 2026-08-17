# Recursion Lab — Project Memory

## Overview
Frontend-only Vite + React + TypeScript SPA that teaches recursion & backtracking
by simulating 6 algorithms step-by-step. No backend, no network.

## Architecture
```
src/sim/            Simulation engine (framework-agnostic, pure TS)
  types.ts          ScalarValue, Vars, CallFrame, ExecutionEvent, SimulationResult, ...
  builder.ts        SimBuilder — emits events + immutable CallFrames in DFS order; fmt()
  snapshot.ts       SnapshotEngine — reconstructs immutable SimSnapshot per event index
  code.ts           CODE (C++ source strings) + LINES (1-based line maps) for all 6
  *Simulator.ts     One file per algorithm; drives SimBuilder
  registry.ts       ALGORITHMS array with defs, defaultInput, simulate, estimateCalls
src/lib/            Hooks
  useTheme.ts       dark/light with localStorage
  useSimController.ts core controller: input/result/engine/snapshot/eventIndex/play/speed/selection/compare/trace
src/components/      Reusable UI
  Dashboard.tsx     landing + progression
  lesson/           LessonView + all panels (Code, Tree, Stack, Vars, Timeline, Output,
                    Explanation, Backtracking, CompareStates, Question, BuildTree,
                    ComplexityExplorer, InputEditor, Controls, Tabs, MiniTree, CompareView)
src/lessons/lessons.ts structured teaching content per algorithm
```

## Key conventions
- **Imports**: ALL `sim/` imports must use `.ts` extensions (required by tsx/Node ESM
  and Vite). Never drop the extension.
- **State model**: `Vars = Record<string, ScalarValue>` where
  `ScalarValue = number | number[] | string | boolean | null`. CallFrame.params and
  .locals are Vars. `ds` (the data structure) is a separate `number[]` field.
- **Events** drive everything: code highlighting, tree growth, call stack, timeline,
  variables, explanations, backward stepping (snapshots are reconstructed from event idx).
- **Backward stepping**: SnapshotEngine.build(idx) walks events 0..idx to rebuild the
  full simulation state. No mutation of original frames.
- **Tree layout**: in-order leaf x assignment (assign x per leaf in DFS, parent = avg of
  children). depth * V_GAP for y. Prevents subtree overlap.
- **EventDecision**: each ENTER_CALL carries a decisionLabel + decisionKind that becomes
  the edge label in the recursion tree.

## Testing
- `scripts/test_*.mts` — one per algorithm; run with `npx tsx scripts/test_<name>.mts`.
- Verified expected outputs for the 6 canonical inputs:
  - subsequence [1,2,3] → 8 outputs in DFS order
  - subsetSum [1,2,1] target=2 → [1,1],[2]
  - combinationSum [2,3,6,7] target=7 → [2,2,3],[7]
  - combinationSum2 [1,1,2] target=2 → [1,1],[2] (with SKIP_DUPLICATE + BREAK events)
  - subsetsWithDup [1,2,2] → 6 subsets in order (with SKIP_DUPLICATE)
  - permute [1,2,3] → 6 permutations (15 swaps balanced with 15 swap-backs)
- Type check: `npx tsc --noEmit`
- Production build: `npx vite build`
- Dev server: `npx vite --host --port 12000`

## Lint/build notes
- tsconfig has `"verbatimModuleSyntax": true` → use `import type` for type-only imports.
- Tailwind via PostCSS; custom CSS variables for theming in src/index.css.
- 2 npm vulnerabilities (moderate/high) from transitive deps — not user-facing for a
  static frontend; acceptable for this educational tool.
