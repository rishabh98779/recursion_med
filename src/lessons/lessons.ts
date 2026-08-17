export interface LessonStep {
  key: string
  title: string
  body: string          // markdown-ish (we render simply)
}

export interface LessonContent {
  id: string
  // ordered teaching stages (Concept → Code → ... → Practice)
  stages: LessonStep[]
  complexity: {
    time: string
    space: string
    explanation: string
    bars: { label: string; value: number; note?: string }[]  // for complexity explorer
  }
  practice: { q: string; a: string }[]
}

export const LESSONS: Record<string, LessonContent> = {
  subsequence: {
    id: 'subsequence',
    stages: [
      { key: 'concept', title: 'Concept', body: 'Every element gives exactly two choices: TAKE it or DON\'T TAKE it. With n elements there are 2^n subsequences. The recursion tree is a full binary tree of depth n.' },
      { key: 'variables', title: 'Variables', body: 'idx — index of the element currently being decided. vec — the subsequence built so far (passed by reference). arr — the input (passed by value, never changes). n — length of arr.' },
      { key: 'base-case', title: 'Base case', body: 'When idx >= n, every element has been decided. vec now holds one complete subsequence, so we print it and return.' },
      { key: 'take', title: 'TAKE branch', body: 'vec.push_back(arr[idx]) records the choice, then subsequence(idx+1) decides on the next element carrying the inclusion.' },
      { key: 'backtrack', title: 'Backtrack', body: 'vec.pop_back() undoes the TAKE so vec returns to its previous state. Only then do we run the DON\'T TAKE branch — which must start from the SAME state as TAKE did.' },
      { key: 'dfs', title: 'DFS order', body: 'Because TAKE is explored first, leaves appear in the order: full-inclusion first, full-exclusion last. For [1,2,3]: [1,2,3],[1,2],[1,3],[1],[2,3],[2],[3],[] .' },
      { key: 'simulate', title: 'Simulate', body: 'Run the simulator: watch the binary tree grow, watch push_back then pop_back, and click any leaf to see its exact vec.' },
      { key: 'complexity', title: 'Complexity', body: 'Time O(2^n · n) — 2^n leaves, each printed in O(n). Space O(n) recursion depth plus the shared vec.' },
    ],
    complexity: {
      time: 'O(2ⁿ · n)', space: 'O(n)',
      explanation: 'A full binary tree of depth n has 2ⁿ leaves; printing each leaf is O(n). The recursion depth is n.',
      bars: [
        { label: 'n=1', value: 2, note: '2¹ leaves' },
        { label: 'n=2', value: 4, note: '2² leaves' },
        { label: 'n=3', value: 8, note: '2³ leaves' },
        { label: 'n=5', value: 32 },
        { label: 'n=10', value: 1024 },
        { label: 'n=20', value: 60000 },
      ],
    },
    practice: [
      { q: 'For arr=[1,2,3], how many subsequences are printed?', a: '2³ = 8.' },
      { q: 'Why must pop_back() happen BEFORE the DON\'T TAKE call?', a: 'So the DON\'T TAKE branch starts from the same vec the TAKE branch did — otherwise state would leak across branches.' },
      { q: 'Is arr modified during the recursion?', a: 'No — it is passed by value, so each call has its own copy (though the values are identical).' },
    ],
  },

  subsetSum: {
    id: 'subsetSum',
    stages: [
      { key: 'concept', title: 'Concept', body: 'Identical Take/Don\'t-Take tree to Code 1, but now each node also carries a running sum s. We only print ds when s equals the target sum at a leaf.' },
      { key: 'extra-state', title: 'Extra state', body: 'Two pieces of state live alongside ds: the running sum s and the target sum (a constant). The "undo" must restore BOTH ds (pop_back) and s (subtract arr[ind]).' },
      { key: 'take', title: 'TAKE', body: 'ds.push_back(arr[ind]); s += arr[ind]; recurse(ind+1). The element is added to both ds and s.' },
      { key: 'backtrack', title: 'Undo', body: 'ds.pop_back(); s -= arr[ind]. Subtracting is the sum-analogue of popping — it restores s to the value it had before TAKE.' },
      { key: 'base-case', title: 'Base case', body: 'When ind == n we check s == sum. If equal, print ds; otherwise this leaf fails the constraint and produces nothing.' },
      { key: 'why-undo-sum', title: 'Why undo the sum', body: 'If we forgot s -= arr[ind], the DON\'T TAKE branch would inherit an inflated sum and could wrongly accept or reject combinations.' },
    ],
    complexity: {
      time: 'O(2ⁿ · n)', space: 'O(n)',
      explanation: 'Same binary tree as Code 1; each leaf does an O(n) print only when the sum matches.',
      bars: [
        { label: 'n=1', value: 2 }, { label: 'n=2', value: 4 }, { label: 'n=3', value: 8 },
        { label: 'n=5', value: 32 }, { label: 'n=10', value: 1024 }, { label: 'n=20', value: 60000 },
      ],
    },
    practice: [
      { q: 'For arr=[1,2,1], target=2, which combinations are printed?', a: '[1,1] and [2] (in DFS take-first order).' },
      { q: 'What two operations restore state after the TAKE subtree?', a: 'ds.pop_back() and s -= arr[ind].' },
      { q: 'How many leaves fail the sum check for arr=[1,2,1], target=2?', a: '6 of the 8 leaves have s≠2.' },
    ],
  },

  combinationSum: {
    id: 'combinationSum',
    stages: [
      { key: 'concept', title: 'Concept', body: 'TAKE keeps the index the SAME (the candidate may be reused); DON\'T TAKE advances the index. This single difference from Code 2 is what enables unlimited reuse.' },
      { key: 'take', title: 'TAKE', body: 'if arr[ind] <= target: push arr[ind]; recurse(ind, target - arr[ind]); pop. Note ind is unchanged in the recursive call.' },
      { key: 'skip', title: 'DON\'T TAKE', body: 'recurse(ind + 1, target). We move past this candidate forever; target and ds are unchanged.' },
      { key: 'reuse', title: 'Reuse', body: 'Because TAKE keeps ind, we can pick the same candidate many times. E.g. target=7, candidates=[2,3,6,7] gives [2,2,3] (2 used twice) and [7].' },
      { key: 'base-case', title: 'Base case', body: 'When ind == arr.size() we check target == 0; if so, ds is a valid combination.' },
      { key: 'pruning', title: 'Pruning', body: 'The condition arr[ind] <= target prevents taking an oversized candidate, so target never goes negative via TAKE.' },
    ],
    complexity: {
      time: 'O(2^(t/m) · n) roughly', space: 'O(t/m)',
      explanation: 'Branching depth is bounded by target/min(candidate). Exponential in target/min, not just in n.',
      bars: [
        { label: 't=7 (min2)', value: 41 }, { label: 't=8', value: 70 }, { label: 't=10', value: 175 },
        { label: 't=12', value: 400 }, { label: 't=20', value: 3000 },
      ],
    },
    practice: [
      { q: 'Why does the TAKE recursive call keep ind the same?', a: 'So the same candidate can be chosen again — that is what "unlimited use" means.' },
      { q: 'For candidates=[2,3,6,7], target=7, what are the valid combinations?', a: '[2,2,3] and [7].' },
      { q: 'Compare to Code 2: which index movement differs?', a: 'Code 2 TAKE does ind+1 (no reuse); Code 3 TAKE keeps ind (reuse allowed).' },
    ],
  },

  combinationSum2: {
    id: 'combinationSum2',
    stages: [
      { key: 'concept', title: 'From binary to loop', body: 'Instead of two fixed branches (TAKE/DON\'T TAKE), a for-loop generates many choices at one recursion level — each "first pick" for that level is a distinct candidate.' },
      { key: 'sort', title: 'Sort first', body: 'combinationSum2 sorts candidates. Sorting makes duplicates adjacent (so we can skip them) and enables the break-pruning.' },
      { key: 'dup-skip', title: 'Same-level duplicate skip', body: 'if (i > ind && arr[i] == arr[i-1]) continue; At the SAME loop level we only try each value once, preventing duplicate combinations.' },
      { key: 'prune', title: 'Break pruning', body: 'if (arr[i] > target) break; Because the array is sorted, once a candidate exceeds target, all later ones do too — stop the loop early.' },
      { key: 'forward', title: 'No reuse', body: 'The recursive call uses i + 1, so each candidate is used at most once per combination.' },
      { key: 'base-case', title: 'Base case', body: 'When target == 0, ds is a valid combination; save and return. (No need to wait for the end — target reaching 0 is the success condition.)' },
    ],
    complexity: {
      time: 'O(2ⁿ) worst case', space: 'O(n)',
      explanation: 'The loop prunes heavily; worst case (no pruning) is still exponential in n.',
      bars: [
        { label: 'n=3', value: 4 }, { label: 'n=5', value: 16 }, { label: 'n=8', value: 128 },
        { label: 'n=10', value: 512 }, { label: 'n=15', value: 8000 },
      ],
    },
    practice: [
      { q: 'For arr=[1,1,2], target=2 (sorted), what are the valid combinations?', a: '[1,1] and [2] — the duplicate 1s do not create a second [1,1].' },
      { q: 'Why sort first?', a: 'To make duplicates adjacent (for skip) and to make break-pruning valid.' },
      { q: 'What does i + 1 (not ind + 1) in the recursive call mean?', a: 'We move past the chosen element so it cannot be reused in this combination.' },
    ],
  },

  subsetsWithDup: {
    id: 'subsetsWithDup',
    stages: [
      { key: 'concept', title: 'Every node is a subset', body: 'Unlike Code 1 (which only outputs at leaves), Code 5 saves ds IMMEDIATELY on entry — so EVERY recursion node corresponds to a valid subset.' },
      { key: 'save', title: 'Save on entry', body: 'ans.push_back(ds) is the first statement. The empty set is saved at the root; every push-and-recurse creates a new subset at the child.' },
      { key: 'loop', title: 'Loop recursion', body: 'A for-loop picks the next element to add; recurse with i + 1 so each element is used at most once.' },
      { key: 'dup-skip', title: 'Duplicate skip', body: 'if (i != ind && nums[i] == nums[i-1]) continue; At the same loop level, skip a value already used as the "next element" to avoid duplicate subsets.' },
      { key: 'backtrack', title: 'Backtrack', body: 'After a recursive child returns, pop_back() restores ds so the next loop iteration can try a different next-element.' },
    ],
    complexity: {
      time: 'O(2ⁿ · n)', space: 'O(n)',
      explanation: 'Up to 2ⁿ subsets (fewer with duplicates); each saved in O(n).',
      bars: [
        { label: 'n=3', value: 6 }, { label: 'n=5', value: 32 }, { label: 'n=8', value: 256 },
        { label: 'n=10', value: 1024 }, { label: 'n=15', value: 8000 },
      ],
    },
    practice: [
      { q: 'For nums=[1,2,2] (sorted), list the subsets in order.', a: '[], [1], [1,2], [1,2,2], [2], [2,2].' },
      { q: 'Why is the empty set a subset here but not in Code 1?', a: 'Code 5 saves ds on entry; the root enters with ds=[] so [] is saved.' },
      { q: 'What does i + 1 enforce?', a: 'Each element used at most once per subset, keeping subsets in sorted order.' },
    ],
  },

  permute: {
    id: 'permute',
    stages: [
      { key: 'concept', title: 'Filling positions', body: 'A new mental model: index is the POSITION being filled, not an element. At each index we choose who goes there by swapping.' },
      { key: 'swap', title: 'Swap → recurse → swap back', body: 'for i in [index, n): swap(nums[index], nums[i]); recurse(index+1); swap(nums[index], nums[i]). The swap places candidate nums[i] into position index.' },
      { key: 'undo', title: 'Undo = swap back', body: 'Because permutations share ONE array, after a subtree returns we swap the same two positions back so the next i starts from the same arrangement.' },
      { key: 'base-case', title: 'Base case', body: 'When index == n, every position is filled; nums is a complete permutation, save it.' },
      { key: 'count', title: 'n! permutations', body: 'Position 0 has n choices, position 1 has n-1, ... → n! leaves. For [1,2,3] that is 6 permutations.' },
    ],
    complexity: {
      time: 'O(n! · n)', space: 'O(n)',
      explanation: 'n! permutations, each saved in O(n). Swaps are O(1) each but the number of calls is ~Σk!.',
      bars: [
        { label: '1!', value: 1 }, { label: '2!', value: 2 }, { label: '3!', value: 6 },
        { label: '4!', value: 24 }, { label: '5!', value: 120 }, { label: '6!', value: 720 }, { label: '7!', value: 5040 },
      ],
    },
    practice: [
      { q: 'For nums=[1,2,3], how many permutations?', a: '3! = 6.' },
      { q: 'Why swap back after the recursive call?', a: 'To restore the shared array so the next loop iteration places a different candidate at the same position.' },
      { q: 'What does index represent here, vs ind in Code 2?', a: 'index is the POSITION being filled; ind in Code 2 is the element being decided.' },
    ],
  },
}
