# Recursion Lab

Learn recursion and backtracking by **watching it execute** — a frontend-only
interactive educational web application that steps through six recursive
backtracking algorithms, showing the recursion tree, call stack, variables,
code highlighting, execution timeline, output, and natural-language
explanations, all synchronized and reversible (step forward *and* backward).

> The goal: at any moment the student can answer — *Where am I? What call am
> I in? What variables exist? What line is executing? Why did this call
> happen? What choice was made? What will happen next? What will be undone?*

## The six algorithms (progressive)

| # | Algorithm | Pattern | Default input |
|---|-----------|---------|---------------|
| 1 | Subsequences | Binary Take/Don't-Take | `[1,2,3]` |
| 2 | Subsequence Sum | Take/Don't-Take + running sum | `[1,2,1]`, sum=2 |
| 3 | Combination Sum | Reuse (index stays on TAKE) | `[2,3,6,7]`, target=7 |
| 4 | Combination Sum II | Loop recursion + dedup + break | `[1,1,2]`, target=2 |
| 5 | Subsets II | Every node is a subset + dedup | `[1,2,2]` |
| 6 | Permutations | Fill positions via swap / swap-back | `[1,2,3]` |

Each lesson connects **code → function call → state → decision → recursive
call → tree node → call stack → backtrack → return** as different views of
the same execution.

## Features

- **Simulation engine** with an immutable event model
  (`ENTER_CALL`, `CHECK_BASE_CASE`, `PUSH`, `POP`, `ADD_SUM`,
  `SUBTRACT_SUM`, `SWAP`, `SWAP_BACK`, `SKIP_DUPLICATE`, `BREAK`,
  `RECURSE`, `RETURN`, `OUTPUT`, `SUCCESS`, `FAILURE`, …).
- **Run / Pause / Reset / Step forward / Step backward** (snapshots rebuilt
  per event index → fully reversible).
- **Speed slider**.
- **Interactive recursion tree**: zoom, pan, click nodes, ancestor/descendant
  highlight, decision edge labels, success/fail leaf markers.
- **Call stack** visualization (active calls only, distinguished from the
  full recursion tree).
- **Variable inspector** per selected call.
- **Code viewer** with line highlighting synced to the current event.
- **Execution timeline** with click-to-jump.
- **Output panel** in true DFS traversal order.
- **"Why this call?"** explanation generated dynamically from current state.
- **Backtracking visualization** (before → undo → restored) per pop / subtract / swap-back.
- **"What happens next?" quiz** that predicts the next event.
- **"Draw the tree yourself"** mode.
- **Compare two algorithms** side-by-side (structure, choice, index movement,
  state, base case, output condition, dedup, reuse).
- **Complexity explorer** (measured call counts + conceptual growth bars).
- **Input playground** with per-algorithm limits and large-tree warnings.
- **Dark / light theme**, keyboard navigation (←/→ step, space play/pause, R reset),
  reduced-motion support.

## Run

```bash
npm install
npm run dev      # http://localhost:12000
npm run build    # production build to dist/
npm run preview  # preview the production build
```

Type check: `npx tsc --noEmit`.
Simulator tests: `npx tsx scripts/test_<name>.mts` for each algorithm.

## Architecture

```
Algorithm Definitions → Simulation Engine → Execution Events
   → Immutable Simulation States → UI Views
```

- `src/sim/` — pure-TS simulation engine (types, builder, snapshot, code, six
  simulators, registry). Framework-agnostic.
- `src/lib/` — React hooks (theme, sim controller).
- `src/components/lesson/` — reusable UI panels (no per-algorithm duplication).
- `src/lessons/lessons.ts` — structured teaching content.

The six algorithm simulators are deterministic and faithfully model the
supplied C++ logic (including same-level duplicate skipping, break pruning,
and swap/swap-back restoration). No arbitrary C++ is compiled — each
algorithm has dedicated simulation logic.

Frontend-only: no backend, database, auth, or network calls. All execution
is simulated deterministically in the browser.
