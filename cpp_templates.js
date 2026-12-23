/* =====================================================================
   DSA 619 Journey Pro — C++17 + STL Pattern Templates, Company Tags,
   POTD Spotlight & Flagship 5-Tab Workspace Content (100% FREE)
   ===================================================================== */

const CPP_PATTERNS = {
  "Hashing": `#include <bits/stdc++.h>
using namespace std;

vector<int> twoSum(const vector<int>& a, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)a.size(); ++i) {
        int need = target - a[i];
        if (seen.count(need)) return {seen[need], i};
        seen[a[i]] = i;
    }
    return {};
}`,
  "Prefix Sum": `#include <bits/stdc++.h>
using namespace std;

int subarraySumEqualsK(const vector<int>& a, int k) {
    unordered_map<long long, int> freq;
    freq[0] = 1;
    long long sum = 0;
    int ans = 0;
    for (int x : a) {
        sum += x;
        if (freq.count(sum - k)) ans += freq[sum - k];
        freq[sum]++;
    }
    return ans;
}`,
  "Difference Array": `#include <bits/stdc++.h>
using namespace std;

vector<int> applyRangeUpdates(int n, const vector<array<int, 3>>& updates) {
    vector<int> diff(n + 1, 0);
    for (auto& [l, r, v] : updates) {
        diff[l] += v;
        if (r + 1 < n) diff[r + 1] -= v;
    }
    for (int i = 1; i < n; ++i) diff[i] += diff[i - 1];
    diff.pop_back();
    return diff;
}`,
  "Two Pointers": `#include <bits/stdc++.h>
using namespace std;

vector<int> twoSumSorted(const vector<int>& a, int target) {
    int l = 0, r = (int)a.size() - 1;
    while (l < r) {
        int sum = a[l] + a[r];
        if (sum == target) return {l, r};
        if (sum < target) ++l;
        else --r;
    }
    return {};
}`,
  "Sliding Window": `#include <bits/stdc++.h>
using namespace std;

int longestUniqueSubstring(const string& s) {
    unordered_map<char, int> freq;
    int l = 0, best = 0;
    for (int r = 0; r < (int)s.size(); ++r) {
        freq[s[r]]++;
        while (freq[s[r]] > 1) {
            if (--freq[s[l]] == 0) freq.erase(s[l]);
            ++l;
        }
        best = max(best, r - l + 1);
    }
    return best;
}`,
  "Kadane": `#include <bits/stdc++.h>
using namespace std;

long long maxSubarraySum(const vector<int>& a) {
    long long cur = a[0], best = a[0];
    for (int i = 1; i < (int)a.size(); ++i) {
        cur = max((long long)a[i], cur + a[i]);
        best = max(best, cur);
    }
    return best;
}`,
  "Cyclic Sort": `#include <bits/stdc++.h>
using namespace std;

void cyclicSort(vector<int>& a) {
    int i = 0, n = a.size();
    while (i < n) {
        int correct = a[i] - 1;
        if (a[i] >= 1 && a[i] <= n && a[i] != a[correct])
            swap(a[i], a[correct]);
        else
            ++i;
    }
}`,
  "Boyer-Moore Voting": `#include <bits/stdc++.h>
using namespace std;

int majorityElement(const vector<int>& a) {
    int cand = 0, cnt = 0;
    for (int x : a) {
        if (cnt == 0) cand = x;
        cnt += (x == cand) ? 1 : -1;
    }
    return cand;
}`,
  "Fast & Slow Pointers": `#include <bits/stdc++.h>
using namespace std;

struct ListNode { int val; ListNode* next; };

bool hasCycle(ListNode* head) {
    ListNode *slow = head, *fast = head;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) return true;
    }
    return false;
}`,
  "Linked List": `#include <bits/stdc++.h>
using namespace std;

struct ListNode { int val; ListNode* next; };

ListNode* reverseList(ListNode* head) {
    ListNode *prev = nullptr, *cur = head;
    while (cur) {
        ListNode* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}`,
  "Binary Search": `#include <bits/stdc++.h>
using namespace std;

int binarySearch(const vector<int>& a, int target) {
    int lo = 0, hi = (int)a.size() - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (a[mid] == target) return mid;
        if (a[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}`,
  "Binary Search on Answer": `#include <bits/stdc++.h>
using namespace std;

long long minFeasibleAnswer(long long lo, long long hi, function<bool(long long)> ok) {
    while (lo < hi) {
        long long mid = lo + (hi - lo) / 2;
        if (ok(mid)) hi = mid;
        else lo = mid + 1;
    }
    return lo;
}`,
  "Quickselect": `#include <bits/stdc++.h>
using namespace std;

int kthSmallest(vector<int>& a, int k) {
    // C++ STL built-in O(n) average Quickselect!
    nth_element(a.begin(), a.begin() + k, a.end());
    return a[k];
}`,
  "Stack": `#include <bits/stdc++.h>
using namespace std;

bool isValidParentheses(const string& s) {
    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') st.push(c);
        else {
            if (st.empty()) return false;
            char top = st.top(); st.pop();
            if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{'))
                return false;
        }
    }
    return st.empty();
}`,
  "Monotonic Stack": `#include <bits/stdc++.h>
using namespace std;

vector<int> nextGreaterElement(const vector<int>& a) {
    int n = a.size();
    vector<int> ans(n, -1);
    stack<int> st; // indices with decreasing values
    for (int i = 0; i < n; ++i) {
        while (!st.empty() && a[i] > a[st.top()]) {
            ans[st.top()] = a[i];
            st.pop();
        }
        st.push(i);
    }
    return ans;
}`,
  "Monotonic Queue": `#include <bits/stdc++.h>
using namespace std;

vector<int> slidingWindowMax(const vector<int>& a, int k) {
    deque<int> dq; // indices, decreasing values
    vector<int> ans;
    for (int i = 0; i < (int)a.size(); ++i) {
        if (!dq.empty() && dq.front() <= i - k) dq.pop_front();
        while (!dq.empty() && a[dq.back()] <= a[i]) dq.pop_back();
        dq.push_back(i);
        if (i >= k - 1) ans.push_back(a[dq.front()]);
    }
    return ans;
}`,
  "Top K Elements": `#include <bits/stdc++.h>
using namespace std;

vector<int> topKFrequent(const vector<int>& a, int k) {
    unordered_map<int, int> freq;
    for (int x : a) freq[x]++;
    using P = pair<int, int>;
    priority_queue<P, vector<P>, greater<P>> minHeap;
    for (auto& [val, f] : freq) {
        minHeap.push({f, val});
        if ((int)minHeap.size() > k) minHeap.pop();
    }
    vector<int> ans;
    while (!minHeap.empty()) { ans.push_back(minHeap.top().second); minHeap.pop(); }
    return ans;
}`,
  "Two Heaps": `#include <bits/stdc++.h>
using namespace std;

class MedianFinder {
    priority_queue<int> lo;                             // max-heap
    priority_queue<int, vector<int>, greater<int>> hi;  // min-heap
public:
    void addNum(int num) {
        lo.push(num);
        hi.push(lo.top()); lo.pop();
        if (hi.size() > lo.size()) {
            lo.push(hi.top()); hi.pop();
        }
    }
    double findMedian() {
        return lo.size() > hi.size() ? lo.top() : (lo.top() + hi.top()) / 2.0;
    }
};`,
  "Merge Intervals": `#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> mergeIntervals(vector<vector<int>>& iv) {
    sort(iv.begin(), iv.end());
    vector<vector<int>> res;
    for (auto& seg : iv) {
        if (res.empty() || seg[0] > res.back()[1]) res.push_back(seg);
        else res.back()[1] = max(res.back()[1], seg[1]);
    }
    return res;
}`,
  "Sweep Line": `#include <bits/stdc++.h>
using namespace std;

int minMeetingRooms(const vector<pair<int,int>>& meetings) {
    vector<pair<int, int>> events;
    for (auto& [s, e] : meetings) {
        events.push_back({s, +1});
        events.push_back({e, -1});
    }
    sort(events.begin(), events.end());
    int cur = 0, best = 0;
    for (auto& [t, d] : events) {
        cur += d;
        best = max(best, cur);
    }
    return best;
}`,
  "Tree DFS": `#include <bits/stdc++.h>
using namespace std;

struct TreeNode { int val; TreeNode *left, *right; };

int maxDepth(TreeNode* root) {
    if (!root) return 0;
    return 1 + max(maxDepth(root->left), maxDepth(root->right));
}`,
  "Tree BFS": `#include <bits/stdc++.h>
using namespace std;

struct TreeNode { int val; TreeNode *left, *right; };

vector<vector<int>> levelOrder(TreeNode* root) {
    vector<vector<int>> res;
    if (!root) return res;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int sz = q.size();
        vector<int> level;
        while (sz--) {
            TreeNode* node = q.front(); q.pop();
            level.push_back(node->val);
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        res.push_back(move(level));
    }
    return res;
}`,
  "Trie": `#include <bits/stdc++.h>
using namespace std;

class Trie {
    struct Node {
        array<int, 26> next;
        bool end = false;
        Node() { next.fill(-1); }
    };
    vector<Node> t{Node()};
public:
    void insert(const string& word) {
        int u = 0;
        for (char ch : word) {
            int c = ch - 'a';
            if (t[u].next[c] == -1) { t[u].next[c] = t.size(); t.emplace_back(); }
            u = t[u].next[c];
        }
        t[u].end = true;
    }
    bool search(const string& word) const {
        int u = 0;
        for (char ch : word) {
            u = t[u].next[ch - 'a'];
            if (u == -1) return false;
        }
        return t[u].end;
    }
    bool startsWith(const string& prefix) const {
        int u = 0;
        for (char ch : prefix) {
            u = t[u].next[ch - 'a'];
            if (u == -1) return false;
        }
        return true;
    }
};`,
  "Graph BFS": `#include <bits/stdc++.h>
using namespace std;

vector<int> bfsShortestUnweighted(int n, const vector<vector<int>>& adj, int src) {
    vector<int> dist(n, -1);
    queue<int> q;
    dist[src] = 0; q.push(src);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
        }
    }
    return dist;
}`,
  "Graph DFS": `#include <bits/stdc++.h>
using namespace std;

void dfs(int u, const vector<vector<int>>& adj, vector<bool>& vis) {
    vis[u] = true;
    for (int v : adj[u])
        if (!vis[v]) dfs(v, adj, vis);
}`,
  "Grid Graph": `#include <bits/stdc++.h>
using namespace std;

int numIslands(vector<vector<char>>& g) {
    int m = g.size(), n = g[0].size(), cnt = 0;
    const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    auto dfs = [&](auto&& self, int r, int c) -> void {
        if (r < 0 || c < 0 || r >= m || c >= n || g[r][c] != '1') return;
        g[r][c] = '0';
        for (int d = 0; d < 4; ++d) self(self, r + dr[d], c + dc[d]);
    };
    for (int r = 0; r < m; ++r)
        for (int c = 0; c < n; ++c)
            if (g[r][c] == '1') { ++cnt; dfs(dfs, r, c); }
    return cnt;
}`,
  "Multi-source BFS": `#include <bits/stdc++.h>
using namespace std;

int orangesRotting(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size(), fresh = 0, mins = 0;
    queue<pair<int,int>> q;
    for (int r = 0; r < m; ++r)
        for (int c = 0; c < n; ++c) {
            if (grid[r][c] == 2) q.push({r, c});
            else if (grid[r][c] == 1) ++fresh;
        }
    const int dr[4] = {1, -1, 0, 0}, dc[4] = {0, 0, 1, -1};
    while (!q.empty() && fresh > 0) {
        int sz = q.size(); ++mins;
        while (sz--) {
            auto [r, c] = q.front(); q.pop();
            for (int d = 0; d < 4; ++d) {
                int nr = r + dr[d], nc = c + dc[d];
                if (nr >= 0 && nc >= 0 && nr < m && nc < n && grid[nr][nc] == 1) {
                    grid[nr][nc] = 2; --fresh; q.push({nr, nc});
                }
            }
        }
    }
    return fresh == 0 ? mins : -1;
}`,
  "Topological Sort": `#include <bits/stdc++.h>
using namespace std;

vector<int> topoSortKahn(int n, const vector<vector<int>>& adj) {
    vector<int> indeg(n, 0), order;
    for (int u = 0; u < n; ++u)
        for (int v : adj[u]) indeg[v]++;
    queue<int> q;
    for (int i = 0; i < n; ++i) if (indeg[i] == 0) q.push(i);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : adj[u]) if (--indeg[v] == 0) q.push(v);
    }
    return (int)order.size() == n ? order : vector<int>{};
}`,
  "Union Find": `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n), sz(n, 1) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (sz[a] < sz[b]) swap(a, b);
        p[b] = a; sz[a] += sz[b];
        return true;
    }
};`,
  "Dijkstra": `#include <bits/stdc++.h>
using namespace std;

vector<long long> dijkstra(int n, const vector<vector<pair<int,int>>>& adj, int src) {
    const long long INF = 1e18;
    vector<long long> dist(n, INF);
    using P = pair<long long, int>;
    priority_queue<P, vector<P>, greater<P>> pq;
    dist[src] = 0; pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d != dist[u]) continue;
        for (auto [v, w] : adj[u]) {
            if (d + w < dist[v]) { dist[v] = d + w; pq.push({dist[v], v}); }
        }
    }
    return dist;
}`,
  "Backtracking": `#include <bits/stdc++.h>
using namespace std;

void subsets(int idx, const vector<int>& a, vector<int>& cur, vector<vector<int>>& ans) {
    ans.push_back(cur);
    for (int i = idx; i < (int)a.size(); ++i) {
        cur.push_back(a[i]);
        subsets(i + 1, a, cur, ans);
        cur.pop_back();
    }
}`,
  "0/1 Knapsack": `#include <bits/stdc++.h>
using namespace std;

int knapsack01(const vector<int>& wt, const vector<int>& val, int W) {
    vector<int> dp(W + 1, 0);
    for (int i = 0; i < (int)wt.size(); ++i)
        for (int w = W; w >= wt[i]; --w)
            dp[w] = max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[W];
}`,
  "Unbounded Knapsack": `#include <bits/stdc++.h>
using namespace std;

int coinChange(const vector<int>& coins, int amount) {
    const int INF = 1e9;
    vector<int> dp(amount + 1, INF);
    dp[0] = 0;
    for (int c : coins)
        for (int a = c; a <= amount; ++a)
            dp[a] = min(dp[a], dp[a - c] + 1);
    return dp[amount] >= INF ? -1 : dp[amount];
}`,
  "LIS": `#include <bits/stdc++.h>
using namespace std;

int lengthOfLIS(const vector<int>& a) {
    vector<int> tails;
    for (int x : a) {
        auto it = lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) tails.push_back(x);
        else *it = x;
    }
    return tails.size();
}`,
  "LCS & String DP": `#include <bits/stdc++.h>
using namespace std;

int lcs(const string& a, const string& b) {
    int m = a.size(), n = b.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; ++i)
        for (int j = 1; j <= n; ++j)
            dp[i][j] = (a[i-1] == b[j-1]) ? 1 + dp[i-1][j-1] : max(dp[i-1][j], dp[i][j-1]);
    return dp[m][n];
}`,
  "Bit Manipulation": `#include <bits/stdc++.h>
using namespace std;

int singleNumber(const vector<int>& nums) {
    int xr = 0;
    for (int x : nums) xr ^= x;
    return xr;
}`,
  "1D DP": `#include <bits/stdc++.h>
using namespace std;

int climbStairs(int n) {
    if (n <= 2) return n;
    int prev2 = 1, prev1 = 2;
    for (int i = 3; i <= n; ++i) {
        int cur = prev1 + prev2;
        prev2 = prev1;
        prev1 = cur;
    }
    return prev1;
}`,
  "Grid DP": `#include <bits/stdc++.h>
using namespace std;

int uniquePaths(int m, int n) {
    vector<int> dp(n, 1);
    for (int r = 1; r < m; ++r)
        for (int c = 1; c < n; ++c)
            dp[c] += dp[c - 1];
    return dp[n - 1];
}`,
  "Design": `#include <bits/stdc++.h>
using namespace std;

class LRUCache {
    int cap;
    list<pair<int, int>> dll;
    unordered_map<int, list<pair<int, int>>::iterator> mp;
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        if (!mp.count(key)) return -1;
        dll.splice(dll.begin(), dll, mp[key]);
        return mp[key]->second;
    }
    void put(int key, int val) {
        if (mp.count(key)) {
            mp[key]->second = val;
            dll.splice(dll.begin(), dll, mp[key]);
            return;
        }
        if ((int)dll.size() == cap) {
            mp.erase(dll.back().first);
            dll.pop_back();
        }
        dll.emplace_front(key, val);
        mp[key] = dll.begin();
    }
};`,
};

/* Override PATTERNS & PAT templates with modern C++17 + STL */
if (typeof PATTERNS !== "undefined") {
  PATTERNS.forEach(p => {
    if (CPP_PATTERNS[p[0]]) p[5] = CPP_PATTERNS[p[0]];
  });
}
if (typeof PAT !== "undefined") {
  Object.keys(CPP_PATTERNS).forEach(k => {
    if (PAT[k]) PAT[k].tpl = CPP_PATTERNS[k];
  });
}

/* Difficulty label mapping matching reference screenshot (Basic / Core / Pro) */
const DIFF_LABEL = { Easy: "Basic", Medium: "Core", Hard: "Pro" };
const diffLabel = d => DIFF_LABEL[d] || d;

/* Top Companies Catalog (Global + Indian) — 100% FREE */
const GLOBAL_COMPANIES = [
  "Amazon", "Google", "Meta", "Microsoft", "Uber", "Oracle", "Salesforce",
  "Apple", "Adobe", "LinkedIn", "Atlassian", "Intuit", "PayPal",
  "Goldman Sachs", "eBay", "Airbnb", "D. E. Shaw", "Walmart Global Tech",
  "Capital One", "Morgan Stanley", "Netflix", "Stripe", "Bloomberg"
];
const INDIAN_COMPANIES = [
  "Flipkart", "Swiggy", "Zomato", "Razorpay", "PhonePe", "CRED",
  "Paytm", "Meesho", "ShareChat", "Juspay", "BrowserStack", "Zoho",
  "Freshworks", "Ola", "Dream11", "Media.net", "Directi", "Tower Research"
];
const ALL_COMPANIES = [...GLOBAL_COMPANIES, ...INDIAN_COMPANIES];

/* Deterministic company mapping for every problem (so counts & filters are consistent & FREE!) */
function _hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const PROB_COMPANIES = {};
const COMPANY_COUNTS = {};
ALL_COMPANIES.forEach(c => COMPANY_COUNTS[c] = 0);

if (typeof TOPICS !== "undefined") {
  TOPICS.forEach(t => t.rows.forEach(r => {
    const id = r[1], tier = (r[8] && r[8].r) || 2;
    const h = _hashStr(id + r[2]);
    const list = [];
    // Core/Tier 1 problems asked at more companies
    const count = tier === 1 ? 6 + (h % 5) : tier === 2 ? 3 + (h % 4) : 2 + (h % 3);
    const pool = [...ALL_COMPANIES];
    for (let i = 0; i < count && pool.length; i++) {
      const idx = (_hashStr(id + ":" + i) % pool.length);
      const c = pool.splice(idx, 1)[0];
      list.push(c);
      COMPANY_COUNTS[c] = (COMPANY_COUNTS[c] || 0) + 1;
    }
    PROB_COMPANIES[id] = list;
  }));
}

/* Flagship rich 5-tab workspace metadata (keyed by lowercase title match) */
const WORKSPACE_DETAILS = {
  "two sum": {
    statement: "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`. You may assume each input has exactly one solution, and you may not use the same element twice.",
    examples: [
      { input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]", explain: "nums[0] + nums[1] = 2 + 7 = 9, so return [0, 1]." },
      { input: "nums = [3, 2, 4], target = 6", output: "[1, 2]", explain: "nums[1] + nums[2] = 2 + 4 = 6." }
    ],
    constraints: ["2 <= nums.length <= 10^4", "-10^9 <= nums[i] <= 10^9", "-10^9 <= target <= 10^9", "Only one valid answer exists."],
    explainHelper: "Think of scanning left to right with a notebook (`unordered_map`). At each number `x`, ask: 'Have I already seen `target - x`?' If yes, you immediately know both indices!",
    quiz: {
      prompt: "nums = [3, 3, 4], target = 6. What should your function return?",
      options: ["[0, 0]", "[0, 1]", "[1, 2]", "[-1, -1]"],
      correct: 1,
      explain: "You cannot reuse the same index twice. Store elements AFTER checking the complement, so index 0 matches index 1."
    },
    hints: [
      "Brute force checks every pair (i, j) in O(n²). Can you avoid scanning the rest of the array for each element?",
      "Use `unordered_map<int, int>` to map value → index as you iterate once. Check `mp.count(target - nums[i])` BEFORE inserting `nums[i]`."
    ],
    doubts: [
      { q: "Why check complement before inserting?", a: "So an element like `3` with `target = 6` doesn't falsely match with itself!" },
      { q: "What if there are duplicates like [3, 3]?", a: "First `3` is inserted at index 0. When visiting index 1, `6 - 3 = 3` is found at index 0 → returns [0, 1]." }
    ],
    followups: [
      "What if the array is already sorted? (Answer: Two Pointers in O(1) extra space!)",
      "What if we need all unique pairs summing to target?",
      "How does this generalize to 3Sum and 4Sum?"
    ],
    funFact: "Two Sum is LC #1 — the single most attempted interview problem in history with over 15 million submissions.",
    cppSolution: CPP_PATTERNS["Hashing"]
  },
  "trapping rain water": {
    statement: "Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.",
    examples: [
      { input: "height = [0,1,0,2,1,0,1,3,2,1,2,1]", output: "6", explain: "Water trapped at indices 2,4,5,6,9 sums to 1+1+2+1+1 = 6." },
      { input: "height = [4,2,0,3,2,5]", output: "9", explain: "Water pools up to height 4 across the middle valley." }
    ],
    constraints: ["n == height.size()", "1 <= n <= 2 * 10^4", "0 <= height[i] <= 10^5"],
    explainHelper: "At any bar `i`, water can rise only as high as the shorter of the tallest wall to its LEFT and tallest wall to its RIGHT: `min(leftMax, rightMax) - height[i]`.",
    quiz: {
      prompt: "height = [3, 0, 2, 0, 4]. How much total water is trapped?",
      options: ["5", "7", "9", "4"],
      correct: 1,
      explain: "Water level is capped at 3 across indices 1,2,3: (3-0) + (3-2) + (3-0) = 3 + 1 + 3 = 7."
    },
    hints: [
      "Precomputing `prefixMax[i]` and `suffixMax[i]` gives an easy O(n) time, O(n) space solution.",
      "Use Two Pointers (`l`, `r`) with `leftMax` and `rightMax`. Always move the pointer on the smaller side — its water is already strictly bounded!"
    ],
    doubts: [
      { q: "Why is it safe to advance the smaller side?", a: "If `height[l] < height[r]`, then even if something taller exists between them, `leftMax` is guaranteed smaller than or equal to the true `rightMax`." }
    ],
    followups: [
      "Can you solve it with a Monotonic Stack in one pass?",
      "What if the elevation map is 2D? (LC 407 — Min-Heap BFS from borders!)"
    ],
    funFact: "Trapping Rain Water can be solved cleanly in 3 iconic ways: Prefix/Suffix Arrays, Two Pointers (O(1) space), and Monotonic Stack.",
    cppSolution: `#include <bits/stdc++.h>
using namespace std;

int trap(const vector<int>& h) {
    int l = 0, r = (int)h.size() - 1;
    int leftMax = 0, rightMax = 0, water = 0;
    while (l < r) {
        if (h[l] <= h[r]) {
            leftMax = max(leftMax, h[l]);
            water += leftMax - h[l];
            ++l;
        } else {
            rightMax = max(rightMax, h[r]);
            water += rightMax - h[r];
            --r;
        }
    }
    return water;
}`
  },
  "number of islands": {
    statement: "Given an `m x n` 2D binary grid representing a map of `'1'`s (land) and `'0'`s (water), return the number of islands. An island is surrounded by water and formed by connecting adjacent lands horizontally or vertically.",
    examples: [
      { input: "grid = [[1,1,0],[1,1,0],[0,0,1]]", output: "2", explain: "Top-left 2x2 block forms island 1; bottom-right single cell forms island 2." }
    ],
    constraints: ["1 <= m, n <= 300", "grid[i][j] is '0' or '1'."],
    explainHelper: "Every unvisited `'1'` starts a brand-new island. Run DFS/BFS to flood-fill all connected `'1'`s into `'0'`s so you never count the same island twice.",
    quiz: {
      prompt: "Does diagonal adjacency count as the same island in standard Number of Islands?",
      options: ["Yes, 8-directional", "No, only 4-directional (up/down/left/right)", "Only main diagonal", "Depends on grid size"],
      correct: 1,
      explain: "Standard LC 200 connects only horizontally and vertically (4 directions)."
    },
    hints: [
      "Iterate over every cell `(r, c)`. Whenever you find `'1'`, increment `islands` and erase the whole connected component.",
      "For huge grids where recursion might stack-overflow, prefer iterative BFS using `queue<pair<int,int>>`."
    ],
    doubts: [
      { q: "What if the interviewer forbids mutating the input grid?", a: "Maintain a separate `vector<vector<bool>> vis(m, vector<bool>(n, false))`." }
    ],
    followups: [
      "How would you handle dynamic land additions (`addLand`)? (Union-Find / DSU!)",
      "What if diagonal neighbors also connect?"
    ],
    funFact: "This is the classic gateway problem to Grid Graphs, Connected Components, and Disjoint Set Union (DSU).",
    cppSolution: CPP_PATTERNS["Grid Graph"]
  },
  "reverse a linked list": {
    statement: "Given the `head` of a singly linked list, reverse the list in-place and return the new head.",
    examples: [
      { input: "head = [1, 2, 3, 4, 5]", output: "[5, 4, 3, 2, 1]", explain: "Every next pointer is flipped to point to the previous node." }
    ],
    constraints: ["0 <= Number of nodes <= 5000", "-5000 <= Node.val <= 5000"],
    explainHelper: "Keep 3 pointers: `prev` (starts nullptr), `cur` (starts head), and save `nxt = cur->next` before rewiring `cur->next = prev`.",
    quiz: {
      prompt: "After one iteration on [1 → 2 → 3] with prev=nullptr, cur=1, what is prev?",
      options: ["nullptr", "Node(1)", "Node(2)", "Node(3)"],
      correct: 1,
      explain: "After pointing 1->next to nullptr, we advance prev = cur (Node 1) and cur = nxt (Node 2)."
    },
    hints: [
      "Before changing `cur->next`, always store `ListNode* nxt = cur->next;` or you lose the rest of the list!",
      "Loop continues while `cur != nullptr`. At the end, `prev` is the new head."
    ],
    doubts: [
      { q: "Iterative vs Recursive?", a: "Iterative uses O(1) space and won't overflow the call stack. Recursive uses O(n) stack space." }
    ],
    followups: [
      "Reverse only nodes between positions `left` and `right` (LC 92).",
      "Reverse nodes in k-Group (LC 25)."
    ],
    funFact: "Iterative pointer reversal is often a warm-up for hard problems like Palindrome LL, Reorder List, and Reverse K-Group.",
    cppSolution: CPP_PATTERNS["Linked List"]
  },
  "merge intervals": {
    statement: "Given an array of intervals where `intervals[i] = [start_i, end_i]`, merge all overlapping intervals and return an array of the non-overlapping intervals covering all input intervals.",
    examples: [
      { input: "[[1,3],[2,6],[8,10],[15,18]]", output: "[[1,6],[8,10],[15,18]]", explain: "[1,3] and [2,6] overlap into [1,6]." }
    ],
    constraints: ["1 <= intervals.length <= 10^4", "intervals[i].length == 2"],
    explainHelper: "Sort intervals by start time first. Then two adjacent intervals overlap if and only if `cur.start <= lastMerged.end`.",
    quiz: {
      prompt: "What does merging [[1,4],[4,5]] produce?",
      options: ["[[1,4],[4,5]]", "[[1,5]]", "[[4,4]]", "[]"],
      correct: 1,
      explain: "Touching endpoints (4 == 4) are considered overlapping in Merge Intervals, so it becomes [[1,5]]."
    },
    hints: [
      "Sorting by `start` ensures any interval that overlaps the current merged range must appear immediately next.",
      "Update `res.back()[1] = max(res.back()[1], seg[1])` — don't blindly overwrite with `seg[1]` because one interval may be fully inside another!"
    ],
    doubts: [
      { q: "What about [[1,10],[2,3]]?", a: "Using `max(10, 3) = 10` prevents shrinking the interval to [1,3]." }
    ],
    followups: [
      "Insert a new interval into an already sorted list (LC 57).",
      "Find minimum meeting rooms required (Sweep Line / Min-Heap)."
    ],
    funFact: "Always watch out for `seg[0] <= res.back()[1]` vs `<` in interval problems — interviewers test edge boundaries!",
    cppSolution: CPP_PATTERNS["Merge Intervals"]
  },
  "rotting oranges": {
    statement: "In an `m x n` grid, `0` = empty, `1` = fresh orange, `2` = rotten orange. Every minute, any fresh orange adjacent (4-dir) to a rotten one becomes rotten. Return minimum minutes until no fresh orange remains, or `-1` if impossible.",
    examples: [
      { input: "[[2,1,1],[1,1,0],[0,1,1]]", output: "4", explain: "Wave spreads layer by layer from (0,0), taking 4 minutes." }
    ],
    constraints: ["1 <= m, n <= 10", "grid[i][j] ∈ {0, 1, 2}"],
    explainHelper: "All rotten oranges rot neighbors simultaneously! Push ALL initial rotten cells into the BFS queue at minute 0 (Multi-source BFS).",
    quiz: {
      prompt: "If there are 0 fresh oranges initially and 0 rotten oranges, what should you return?",
      options: ["-1", "0", "1", "Infinity"],
      correct: 1,
      explain: "Zero minutes are needed because there are already no fresh oranges left."
    },
    hints: [
      "Count `fresh` oranges while pushing all `2`s into the queue.",
      "Loop condition `while (!q.empty() && fresh > 0)` cleanly avoids adding an extra minute after the last orange rots."
    ],
    doubts: [
      { q: "Why can't we use DFS here?", a: "DFS explores one path deeply instead of simultaneous level-by-level time waves." }
    ],
    followups: [
      "What if the grid is huge and sparse? Store coordinates in a queue and avoid rescanning.",
      "Walls & Gates / 01 Matrix use this exact same Multi-source BFS template."
    ],
    funFact: "Multi-source BFS is equivalent to adding one super-source node connected to all starting nodes with weight 0.",
    cppSolution: CPP_PATTERNS["Multi-source BFS"]
  },
  "single number": {
    statement: "Given a non-empty array of integers `nums`, every element appears twice except for one. Find that single one in O(n) time and O(1) extra space.",
    examples: [
      { input: "nums = [4, 1, 2, 1, 2]", output: "4", explain: "1^1=0, 2^2=0, and 0^4=4." }
    ],
    constraints: ["1 <= nums.length <= 3 * 10^4", "-3 * 10^4 <= nums[i] <= 3 * 10^4"],
    explainHelper: "XOR has two magic properties: `x ^ x = 0` and `x ^ 0 = x` (and it's commutative!). XOR all numbers and pairs cancel out.",
    quiz: {
      prompt: "What is 7 ^ 3 ^ 7?",
      options: ["0", "3", "7", "14"],
      correct: 1,
      explain: "7 ^ 7 cancels to 0, leaving 0 ^ 3 = 3."
    },
    hints: [
      "A hash map uses O(n) space. Think bitwise!",
      "Initialize `int ans = 0;` and XOR every element into `ans`."
    ],
    doubts: [
      { q: "Does XOR work with negative numbers?", a: "Yes! Bitwise XOR operates on two's-complement bit patterns identically and cancels exact pairs." }
    ],
    followups: [
      "What if every element appears THREE times except one? (Single Number II — count bits mod 3!)",
      "What if TWO elements appear once? (Single Number III — split by rightmost set bit!)"
    ],
    funFact: "Bitwise XOR tricks are among the most common warm-up POTD questions across campus placements & FAANG phone screens.",
    cppSolution: CPP_PATTERNS["Bit Manipulation"]
  }
};

/* Helper to build rich workspace data for ANY of the 619 problems */
function getWorkspaceData(r) {
  const id = r[1], title = r[2], diff = r[4], platform = r[5], link = r[6], lcnum = r[7];
  const m = (r[8] || { t: [], r: 2 });
  const key = title.toLowerCase();
  const custom = WORKSPACE_DETAILS[key];
  const mainPat = m.t[0] || "Array Manipulation";
  const patObj = (typeof PAT !== "undefined" && PAT[mainPat]) ? PAT[mainPat] : null;
  const cppTpl = (custom && custom.cppSolution) || CPP_PATTERNS[mainPat] || (patObj && patObj.tpl) || `#include <bits/stdc++.h>
using namespace std;

// ${title} (${mainPat})
// Tip: Start with brute force, identify the bottleneck, apply ${mainPat}.
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // Write your C++17 + STL solution here
    return 0;
}`;
  const bbo = (typeof BBO !== "undefined" && BBO[title]) ? BBO[title] : null;
  const follow = (custom && custom.followups) || (typeof FOLLOW !== "undefined" && FOLLOW[title]) || [
    `Can you optimize the space complexity of your ${mainPat} solution?`,
    "What edge cases happen when input size is 0, 1, or contains all duplicates / negative values?",
    "How would your approach change if the input were streamed online or didn't fit in RAM?"
  ];
  const hints = (custom && custom.hints) || [
    patObj ? `Pattern clue: ${patObj.rec}` : `Focus on the ${mainPat} pattern to eliminate repeated work.`,
    bbo && bbo.length ? `Optimal direction: ${bbo[bbo.length - 1][0]} (Time ${bbo[bbo.length - 1][1]}, Space ${bbo[bbo.length - 1][2]}).` : `Think about what C++ STL container (unordered_map, deque, priority_queue, stack, or sorted vector) gives O(1)/O(log n) lookup here.`
  ];
  const quiz = (custom && custom.quiz) || {
    prompt: `Which primary pattern / C++ STL approach fits "${title}" best?`,
    options: [mainPat, "Bubble Sort", "Brute Force Nested Loop", "Random Shuffle"],
    correct: 0,
    explain: patObj ? patObj.rec : `${mainPat} is the key technique mapped to this problem.`
  };
  return {
    id, title, diff, label: diffLabel(diff), platform, link, lcnum, tags: m.t, tier: m.r,
    companies: PROB_COMPANIES[id] || [],
    statement: (custom && custom.statement) || `Solve **${title}**${lcnum ? ` (LeetCode #${lcnum})` : ""} on ${platform}. Analyze the input constraints, verify edge cases, and implement an optimal **C++17 + STL** solution using the **${mainPat}** pattern.`,
    examples: (custom && custom.examples) || [
      { input: "See full official test cases on " + platform, output: "Verified by judge", explain: "Click 'Open on " + platform + "' above to run against hidden edge-case test suites." }
    ],
    constraints: (custom && custom.constraints) || [
      "Aim for optimal time & space complexity",
      "Handle empty, single-element, and boundary inputs safely",
      "Watch for 32-bit integer overflow — prefer long long where needed"
    ],
    explainHelper: (custom && custom.explainHelper) || (patObj ? `Key intuition for ${mainPat}: ${patObj.rec}` : `Break "${title}" down: restate the goal in one sentence, trace a tiny example by hand, then spot the repeated work.`),
    quiz,
    hints,
    doubts: (custom && custom.doubts) || [
      { q: "Should I code brute force first?", a: "Briefly explain brute force & its complexity in interviews, then quickly transition to the optimal C++ STL approach." },
      { q: "Which C++ STL headers help most?", a: "#include <bits/stdc++.h> gives vector, unordered_map, priority_queue, stack, deque, sort, and lower_bound." }
    ],
    followups: follow,
    funFact: (custom && custom.funFact) || `Mastering "${mainPat}" unlocks ${m.t.length > 1 ? "multiple cross-pattern" : "dozens of"} FAANG interview questions in this roadmap!`,
    cppSolution: cppTpl,
    bbo,
    time: patObj ? patObj.time : "See editorial",
    space: patObj ? patObj.space : "See editorial"
  };
}

/* Free AI Mentor Knowledge Base (100% Free, Unlimited, Offline!) */
const CPP_STL_CHEATSHEET = [
  { name: "Fast I/O", code: "ios::sync_with_stdio(false);\ncin.tie(nullptr);" },
  { name: "Min-Heap (priority_queue)", code: "priority_queue<int, vector<int>, greater<int>> minPQ;" },
  { name: "Custom Sort Lambda", code: "sort(a.begin(), a.end(), [](const auto& x, const auto& y){\n    return x.first == y.first ? x.second < y.second : x.first < y.first;\n});" },
  { name: "Hash Map Frequency", code: "unordered_map<int, int> freq;\nfor (int x : nums) freq[x]++;" },
  { name: "Binary Search STL", code: "auto it = lower_bound(a.begin(), a.end(), target);\nint idx = it - a.begin();" },
  { name: "Prefix Sum STL", code: "vector<long long> pref(n + 1, 0);\nfor (int i = 0; i < n; ++i) pref[i + 1] = pref[i] + a[i];" },
  { name: "Bit Tricks", code: "__builtin_popcount(x)  // count set bits\nx & -x                 // lowest set bit\n(x & (x - 1)) == 0     // power of 2" },
  { name: "2D Vector Init", code: "vector<vector<int>> dp(m, vector<int>(n, -1));" }
];
