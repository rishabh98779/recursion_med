// Source code strings for the six algorithms, with 1-based line numbers used by simulators
// to drive code highlighting. Keep these in sync with the simulate() implementations.

export const CODE = {
  subsequence: `void subsequence(vector<int>& vec, vector<int> arr, int n, int idx) {
    if (idx >= n) {
        for (int i = 0; i < vec.size(); i++) cout << vec[i] << " ";
        cout << endl;
        return;
    }

    vec.push_back(arr[idx]);
    subsequence(vec, arr, n, idx + 1);

    vec.pop_back();
    subsequence(vec, arr, n, idx + 1);
}`,

  subsetSum: `void printS(int ind, vector<int>& ds, int s, int sum, int arr[], int n) {
    if (ind == n) {
        if (s == sum) {
            for (auto it : ds) cout << it << " ";
            cout << endl;
        }
        return;
    }

    ds.push_back(arr[ind]);
    s = s + arr[ind];

    printS(ind + 1, ds, s, sum, arr, n);

    ds.pop_back();
    s = s - arr[ind];

    printS(ind + 1, ds, s, sum, arr, n);
}`,

  combinationSum: `void findcombination(int ind, int target, vector<int>& arr,
                     vector<vector<int>>& ans, vector<int>& ds) {
    if (ind == arr.size()) {
        if (target == 0) ans.push_back(ds);
        return;
    }

    if (arr[ind] <= target) {
        ds.push_back(arr[ind]);
        findcombination(ind, target - arr[ind], arr, ans, ds);
        ds.pop_back();
    }

    findcombination(ind + 1, target, arr, ans, ds);
}`,

  combinationSum2: `void findcombination(int ind, int target, vector<int>& arr,
                     vector<vector<int>>& ans, vector<int>& ds) {
    if (target == 0) {
        ans.push_back(ds);
        return;
    }

    for (int i = ind; i < arr.size(); i++) {
        if (i > ind && arr[i] == arr[i - 1]) continue;
        if (arr[i] > target) break;

        ds.push_back(arr[i]);
        findcombination(i + 1, target - arr[i], arr, ans, ds);
        ds.pop_back();
    }
}`,

  subsetsWithDup: `void findSubsets(int ind, vector<int>& nums, vector<int>& ds,
                     vector<vector<int>>& ans) {
    ans.push_back(ds);

    for (int i = ind; i < nums.size(); i++) {
        if (i != ind && nums[i] == nums[i - 1]) continue;

        ds.push_back(nums[i]);
        findSubsets(i + 1, nums, ds, ans);
        ds.pop_back();
    }
}`,

  permute: `void recurPermute(int index, vector<int> &nums, vector<vector<int>> &ans) {
    if (index == nums.size()) {
        ans.push_back(nums);
        return;
    }

    for (int i = index; i < nums.size(); i++) {
        swap(nums[index], nums[i]);
        recurPermute(index + 1, nums, ans);
        swap(nums[index], nums[i]);
    }
}`,
}

// Line-number maps (1-based) used by simulators to highlight code.
// These must match the exact line layout in CODE.* above.
export const LINES = {
  subsequence: {
    fnSignature: 1, baseIf: 2, printLoop: 3, printEndl: 4, baseReturn: 5,
    push: 8, takeCall: 9, pop: 11, skipCall: 12,
  },
  subsetSum: {
    fnSignature: 1, baseIf: 2, sumCheck: 3, printLoop: 4, printEndl: 5, baseReturn: 7,
    push: 10, addSum: 11, takeCall: 13, pop: 15, subSum: 16, skipCall: 18,
  },
  combinationSum: {
    fnSignature: 1, baseIf: 3, targetCheck: 4, baseReturn: 5,
    canTake: 8, push: 9, takeCall: 10, pop: 11, skipCall: 14,
  },
  combinationSum2: {
    fnSignature: 1, baseIf: 3, baseSave: 4, baseReturn: 5,
    loop: 8, dupSkip: 9, prune: 10, push: 12, takeCall: 13, pop: 14,
  },
  subsetsWithDup: {
    fnSignature: 1, save: 3, loop: 5, dupSkip: 6, push: 8, takeCall: 9, pop: 10,
  },
  permute: {
    fnSignature: 1, baseIf: 2, baseSave: 3, baseReturn: 4,
    loop: 7, swap: 8, recurse: 9, swapBack: 10,
  },
}
