import { RANKS } from "./data";

export const groups = ["Get set up", "C++ for contests", "How to train"] as const;
type Group = typeof groups[number];
export type Block =
  | { kind: "paragraph" | "heading" | "tip"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "code"; lang: string; code: string }
  | { kind: "table"; header: string[]; rows: string[][] }
  | { kind: "links"; items: [string, string][] };
export interface Lesson { id: string; title: string; summary: string; group: Group; minutes: number; body: Block[] }
const p = (text: string): Block => ({ kind: "paragraph", text });
const h = (text: string): Block => ({ kind: "heading", text });
const tip = (text: string): Block => ({ kind: "tip", text });
const list = (...items: string[]): Block => ({ kind: "list", items });
const code = (lang: string, code: string): Block => ({ kind: "code", lang, code });
const table = (header: string[], rows: string[][]): Block => ({ kind: "table", header, rows });
const links = (...items: [string, string][]): Block => ({ kind: "links", items });
const lesson = (group: Group, id: string, title: string, summary: string, minutes: number, ...body: Block[]): Lesson => ({ group, id, title, summary, minutes, body });
const [start, cpp, train] = groups;
export const lessons = [
  lesson(start, "what-is-cp", "How Codeforces works", "Find your way around problems, rounds and ratings.", 3,
    p("In competitive programming, you write a program that solves a puzzle for every allowed input. Codeforces runs your program on hidden tests. You can practise old problems without a clock or enter a timed contest called a round."),
    h("Choose a round"), p("Divisions group contestants by experience. Div 4 is a good first round, followed by Div 3. Div 2 is harder and Div 1 is for advanced contestants. Educational rounds are rated for the same contestants as Div 2 but scored like Div 3. Global rounds are open to everyone. Check the announcement for rated eligibility and rules."),
    p("Problems have letters such as A, B and C. A is usually the easiest, so open it first. You can solve problems in any order."),
    h("Read the standings"), p("Div 3, Div 4 and Educational rounds use ICPC-style scoring: more solves wins. Ties go to the lower total penalty. Each solved problem adds the minutes from the start of the round to your accepted submission, plus 10 minutes for each earlier wrong attempt on it. An unsolved problem adds no penalty."),
    p("In a standard Div 2 round, each problem starts with a point value. Solving later or submitting wrong answers before a solve reduces what you earn. A hack is a valid input that makes someone else's solution fail. The announcement tells you when hacks are open."),
    h("Find your rank"), p("Your rating changes with your performance relative to other contestants in rated rounds. A problem’s rating estimates its difficulty; solving it in practice does not change yours."),
    table(["Rating", "Rank"], RANKS.map((rank, index) => [index === 0 ? `Below ${RANKS[1].min}` : RANKS[index + 1] ? `${rank.min}–${RANKS[index + 1].min - 1}` : `${rank.min}+`, rank.name]))),
  lesson(start, "account", "Set up your account", "Connect your public results and keep your training progress across devices.", 2,
    list("Register on Codeforces. Pick a handle (your public username) you will recognise on a standings page. Complete the email confirmation if prompted.", "Open Settings in YC. Enter that handle, not your email or password, and sync to import your Codeforces solves.", "Sign in to YC separately to sync your lesson checks and training progress across devices. Connecting a handle alone does not sign you in.", "Open Contests in YC, pick an upcoming round and follow its link to Codeforces. While signed in there, register before the start and check your registration on the contest page."),
    links(["Register on Codeforces", "https://codeforces.com/register"], ["Codeforces contests", "https://codeforces.com/contests"])),
  lesson(start, "setup", "Set up C++", "Compile a program on your computer or run it in your browser.", 4,
    h("Windows"), p("Install MSYS2 in its default location. Open the MSYS2 UCRT64 terminal and install the GNU compiler:"), code("Bash", "pacman -S mingw-w64-ucrt-x86_64-gcc"),
    p("Search Windows for ‘Edit environment variables for your account’. Edit Path, choose New and add C:\\msys64\\ucrt64\\bin. Reopen your editor and terminal. Use the UCRT64 terminal for the Bash commands below; PowerShell handles input redirection differently."),
    h("macOS"), p("Run xcode-select --install to get the command line tools. Apple’s compiler is Clang: it supports standard headers, but not the GNU shortcut bits/stdc++.h. If you use Homebrew, install GNU GCC:"), code("Shell", "brew install gcc\nls \"$(brew --prefix)\"/bin/g++-*"),
    p("Use the name printed there, for example g++-14, instead of g++ in each command below. The number depends on the version Homebrew installed."),
    h("Linux"), p("On Ubuntu or Debian, install the compiler and build tools from a terminal:"), code("Shell", "sudo apt install build-essential"),
    h("Compile and run"), p("Check that the compiler prints a version. In one folder, save the program from the next lesson as sol.cpp and its sample input as input.txt. Open a terminal in that folder and run:"),
    code("Shell", "g++ --version\ng++ -std=c++17 -O2 -Wall -Wextra -o sol sol.cpp\n./sol < input.txt"), p("The compiler creates sol. The last command feeds the file to your program as if you had typed the numbers yourself."),
    h("Choose an editor"), p("Install VS Code and its Microsoft C/C++ extension for help while typing. Competitive Programming Helper (cph) runs sample tests inside the editor. With VS Code open, use the Competitive Companion browser extension on a problem page to send its samples to cph."),
    tip("Prefer not to install anything yet? Sign in to Codeforces, open Custom test, choose a GNU C++ language and paste your program and input. Compare the output yourself; this is not a submission."),
    links(["MSYS2 installer", "https://www.msys2.org/"], ["VS Code", "https://code.visualstudio.com/"], ["Competitive Programming Helper", "https://marketplace.visualstudio.com/items?itemName=DivyanshuAgrawal.competitive-programming-helper"], ["Competitive Companion", "https://github.com/jmerle/competitive-companion"], ["Custom test", "https://codeforces.com/problemset/customtest"])),
  lesson(start, "first-submit", "Make your first submission", "Read a statement, test a small program and interpret the judge’s reply.", 4,
    p("Start with the input and output sections: what numbers arrive, and what must you print? Read the story for the rule connecting them. Examples show one possible exchange; notes may explain why those answers work. The time and memory limits tell you how many resources your program can use."),
    h("Try an array sum"), p("For this practice example, the first number t counts independent test cases. Each case gives n followed by n integers. Print their sum on one line per case. Suppose n is at most 100,000 and each value is between −1,000,000 and 1,000,000."),
    code("Input", "2\n3\n4 -1 6\n1\n0"), code("Output", "9\n0"), p("For the first case, 4 minus 1 plus 6 is 9. Start the sum at zero again for the second case. Only read t when the statement says it exists."),
    code("C++17", String.raw`#include <iostream>
using namespace std;

int main() {
    int tests;
    cin >> tests;
    while (tests--) {
        int size;
        cin >> size;
        long long sum = 0;
        for (int index = 0; index < size; ++index) {
            int value;
            cin >> value;
            sum += value;
        }
        cout << sum << '\n';
    }
}`),
    h("Submit to the judge"), p("Pick a real problem and adapt your solution to its statement. Once its samples match, open Submit, check the problem letter, choose a GNU G++ C++17 or C++20 option and send the full source file, not the executable. Open your submission to see the verdict."),
    table(["Verdict", "What to check"], [["Accepted", "Your output passed the judge’s tests."], ["Wrong answer on test N", "Your answer differed on the indicated test. Try a smaller input that uses the same rule."], ["Time limit exceeded", "Count your loop iterations and look for a loop that never ends."], ["Memory limit exceeded", "Check the size of your largest container."], ["Runtime error", "Check array bounds, division by zero and recursion depth."], ["Compilation error", "Read the first compiler error and check your language selection."]]),
    tip("In rounds with pretests, passing the first set of tests is provisional. After the round, system tests check more inputs, which can include successful hacks. Check the final verdict before counting the solve.")),
  lesson(cpp, "cpp-basics", "Your first C++ toolkit", "Read a sequence, store it and print one answer per case.", 3,
    p("A vector holds a sequence whose length you read at run time. Its first index is 0 and its last is size minus one. A string holds characters; cin reads one whitespace-separated word at a time."),
    p("Try this starter with one case: enter 1, then 3, then the words red oak ox. It prints 8, their total length. Keep main for fast input and the test loop; replace solve with the work for one case."),
    code("C++17", String.raw`#include <iostream>
#include <string>
#include <vector>
using namespace std;

void solve() {
    int size;
    cin >> size;
    vector<string> words(size);
    for (auto& word : words) cin >> word;
    long long letters = 0;
    for (const auto& word : words) letters += word.size();
    cout << letters << '\n';
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int tests;
    cin >> tests;
    while (tests--) solve();
}`),
    p("Many contestants start every file with #include <bits/stdc++.h>, which pulls in the whole standard library at once. It works with GCC and on Codeforces, but not with Apple's Clang. Listing the headers you use, as above, works everywhere."),
    p("A range-for visits each element. With auto, the compiler infers its type. The & makes word refer to the stored element so input changes it; const makes the second loop read-only. Use '\\n' for a new line. Unlike endl, it does not force a flush each time."),
    tip("A typical contest int tops out at 2,147,483,647, about 2.1 billion. Use long long for larger totals. For products, widen an operand before multiplying: 1LL * width * height."), links(["Learn C++", "https://www.learncpp.com/"])),
  lesson(cpp, "stl", "Choose a standard library tool", "Match common contest tasks to C++ containers and algorithms.", 3,
    p("The standard template library (STL) saves you from writing common operations yourself. Suppose you have scores and want the two highest. Store them in a vector and sort them. The lambda below says which of two values should come first."),
    code("C++17", String.raw`#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    vector<int> scores{4, 9, 6};
    sort(scores.begin(), scores.end(), [](int left, int right) {
        return left > right;
    });
    cout << scores[0] << ' ' << scores[1] << '\n';
}`),
    table(["When you need", "Reach for"], [["A growing list or two related values", "vector appends with push_back. A pair keeps two fields, first and second."], ["Counts by key", "map stores keys in order. Increment the entry for each value you read."], ["Sorted membership", "set keeps distinct values; multiset keeps duplicates."], ["Most recent or oldest first", "stack reads top; queue reads front. Both remove with pop."], ["Both ends or the largest item", "deque adds and removes at either end. priority_queue gives you the largest item at top by default."]]),
    p("On a vector sorted in increasing order, lower_bound finds the first value at least your target; upper_bound finds the first strictly greater. Both return a position. If it equals end(), there is no match to read."),
    p("Use accumulate with a 0LL starting value for a wide sum. On a nonempty range, min_element and max_element return positions of the extremes. reverse flips the order in place; count tells you how many entries equal a value."),
    tip("unordered_map uses hash buckets. Lookups are usually fast, but many keys in one bucket can make them slow. A contest hack can expose this worst case. Use map when you want predictable logarithmic lookup."), links(["C++ library reference", "https://en.cppreference.com/w/"])),
  lesson(cpp, "complexity", "Will it be fast enough?", "Use input limits to decide whether your idea is worth coding.", 2,
    p("Let n be the input size. Big O describes how work grows: one scan takes O(n); comparing every pair takes O(n²). At n = 200,000 that pair loop can take billions of steps. Look at the largest allowed n, not just the sample."),
    table(["Largest n", "Rough budget", "Example"], [["10", "O(n!)", "Try every ordering"], ["20", "O(2ⁿ)", "Try every subset"], ["500", "O(n³)", "Three nested scans"], ["5,000", "O(n²)", "Compare pairs"], ["200,000", "O(n log n)", "Sort, then scan"], ["1,000,000", "O(n)", "One scan"]]),
    p("Roughly 10⁸ simple operations per second is a planning estimate, not a promise. Slow operations, extra work per iteration and the actual time limit matter. The cubic row in particular can be tight."),
    p("‘The sum of n over all test cases’ limits the combined input. If that sum is 200,000, a linear scan per case visits at most 200,000 elements altogether. A quadratic loop can still be too slow on one large case."),
    tip("At four bytes per int, 256 MB holds roughly 6 × 10⁷ ints before overhead. Leave room for the rest of your program. A square table needs n times n entries, not twice n.")),
  lesson(cpp, "pitfalls", "Catch common mistakes", "Check the small details that can spoil a correct idea.", 2,
    table(["Symptom", "Check"], [["A large sum looks wrong", "Use long long before the total overflows."], ["A product is wrong even in long long", "Two int operands multiply as int first. Start the expression with 1LL."], ["Large output is slow", "Print a newline instead of flushing with endl for each result."], ["Only the second case fails", "Recreate counters and containers inside solve, or reset globals each case."], ["The last value breaks your loop", "For n elements, stop before index n. Try n = 1."], ["Two decimals look equal but compare unequal", "Use integer arithmetic when possible. For approximate answers follow the tolerance in the statement."], ["Results change between runs", "Initialise local counters before reading them. Check every index."], ["Samples look right but fail", "Remove prompts and labels. Match the required order, spelling and number of lines."]])),
  lesson(train, "practice", "Plan a practice session", "Choose problems that stretch you and return to the ones you missed.", 2,
    p("If you are unrated, start with an 800-rated problem. Once you solve those without help, try the next level. With a rating, aim for problems about 100–200 points above it, and step down if you cannot get started."),
    list("Pick one problem from a YC ladder in Sheets, or follow a guided path in Roadmap. Start the timer and write down one idea before you code.", "Give it 30–45 focused minutes. If you are stuck, read just enough of the editorial (the author’s explanation) to try again.", "Upsolve: finish a problem you could not solve during the session or round. Close the explanation and implement the idea yourself. Star it for Revise and repeat it later without notes."),
    p("Below 1200, volume matters: several short problems give you repeated practice reading input and choosing an approach. Take rated rounds regularly. Between them, enter an unseen past round as a virtual contest to practise with the original clock."), links(["USACO Guide: Bronze", "https://usaco.guide/bronze"], ["CSES problem set", "https://cses.fi/problemset/"])),
  lesson(train, "patterns", "Ideas behind easy problems", "The few observations that solve most problems rated 800 to 1200.", 4,
    p("Most problems below 1200 need no named algorithm. They need one observation, and the same few observations come up again and again. When you are stuck, run through this list."),
    h("Do what the statement says"), p("Many A problems are pure simulation: follow the rules step by step and print the result. The work is in reading carefully and handling every case the statement allows."),
    h("Try every option"), p("If n is small, or there are only a few choices, check them all. Two nested loops over 100 elements take 10,000 steps, which is nothing. Read the limits before you look for something clever."),
    h("Sort first"), p("Sorting puts the smallest and largest values at the ends and equal values next to each other. Many questions about pairs, gaps or the best k elements become a single pass after sorting."),
    h("Count things"), p("Count how often each value or letter appears: in an array when values are small, in a map otherwise. Questions like whether all elements can be made equal, or whether a duplicate exists, often come down to these counts."),
    h("Look at parity"), p("Ask whether the answer depends only on odd and even. An operation that adds 2 never changes parity, so a sum that starts odd stays odd. This settles many yes-or-no problems."),
    h("Check the extremes"), p("The answer is often decided by the minimum, the maximum, or the first and last elements. See what happens to them before you think about the middle."),
    h("Guess, then test on small cases"), p("When a problem asks you to build an array or a string, write out answers for n = 1, 2, 3 and 4 by hand, find a pattern, then test it on a case you did not use to find it."),
    tip("After each solve, write one line on the idea it needed. After fifty problems, that list tells you what to try first."),
    links(["Implementation sheet", "#/sheet/impl"], ["Brute force sheet", "#/sheet/brute"], ["Sorting and counting sheet", "#/sheet/sorting"], ["Greedy, first steps", "#/sheet/greedy0"])),
  lesson(train, "stuck", "Find a way forward", "Turn a blank page into a small experiment before opening the editorial.", 2,
    list("Read the statement again. Restate exactly what you can change and what you must output. Work the smallest legal case by hand, then one with repeated values.", "Brute-force small n: try every legal choice, even if that would be too slow on real inputs. Write down which choice wins. Look for a pattern and try to break it with one more case.", "Ask what stays the same after each move. For example, swapping two entries changes their order but not their sum. Would sorting expose the information you need, or would it destroy an order that matters?"),
    tip("Read the editorial one idea at a time. Stop and explain why the idea works on your smallest case. Close it, implement it, then re-solve from scratch the next day. If you cannot explain a step, that is the step to revisit.")),
  lesson(train, "debug", "Debug with a smaller test", "Compare your solution with a slow answer you trust.", 4,
    p("Run the samples exactly as written. Then try n = 1, all equal values and maximum allowed values. Predict the answer first. Print intermediate values to cerr, not cout, so they do not mix with your answer. Use assert from <cassert> to stop at a condition that should always hold, such as an index staying in range."),
    h("Build a comparison"), p("Suppose your task is to count pairs of equal values. Write a slow brute program that checks each pair of indices once. Have sol compute the same count using frequencies. Make both programs read n followed by n integers and print one count on its own line."),
    p("Save this random generator as gen.cpp. It takes a seed and prints one small legal test. Its small range deliberately makes duplicates common. Compile gen, brute and sol as in the setup guide, using each name for its source and executable."),
    code("C++17", String.raw`#include <iostream>
#include <random>
#include <string>

int main(int argc, char** argv) {
    if (argc != 2) return 1;
    std::mt19937 rng(std::stoul(argv[1]));
    int size = 1 + rng() % 12;
    std::cout << size << '\n';
    for (int index = 0; index < size; ++index)
        std::cout << rng() % 5 << (index + 1 == size ? '\n' : ' ');
}`),
    h("A slow reference"), code("C++17", String.raw`#include <iostream>
#include <vector>

int main() {
    int size;
    std::cin >> size;
    std::vector<int> values(size);
    for (int& value : values) std::cin >> value;
    int pairs = 0;
    for (int left = 0; left < size; ++left)
        for (int right = left + 1; right < size; ++right)
            if (values[left] == values[right]) ++pairs;
    std::cout << pairs << '\n';
}`),
    h("Compare in Bash"), code("Bash", `set -e
for seed in {1..1000}; do
  ./gen "$seed" > case.txt
  ./brute < case.txt > expected.txt
  ./sol < case.txt > actual.txt
  diff -u expected.txt actual.txt || { echo "Mismatch at seed $seed"; break; }
done`),
    h("Compare on Windows"), p("Save this as stress.bat beside the three executables. Run it from Command Prompt. Both scripts overwrite case.txt, expected.txt and actual.txt, so use a practice folder."), code("Batch", `@echo off
for /L %%s in (1,1,1000) do (
  gen.exe %%s > case.txt || exit /b 1
  brute.exe < case.txt > expected.txt || exit /b 1
  sol.exe < case.txt > actual.txt || exit /b 1
  fc /b expected.txt actual.txt > nul || (echo Mismatch at seed %%s & exit /b 1)
)`), tip("At the first difference, keep case.txt. Remove one value, adjust n, and see if the difference remains. Debug the smallest failing input you can find. A thousand matches are useful evidence, not proof.")),
  lesson(train, "contest-day", "Try your first rated round", "Use the clock to make decisions and the finished round to plan practice.", 2,
    h("Before the start"), p("Pick a Div 3 or Div 4 round in Contests. Check the start time, register on Codeforces beforehand and read the rules. Compile your starter once so you know your setup works."),
    h("While the clock runs"), p("Skim A to C first. Choose the one you can explain in your own words. Plan a time to reassess: if you have made no progress for a while, note what you tried and switch problems. Leave time to run samples and check your last submission."),
    h("After the round"), p("Check final verdicts and upsolve one problem you nearly finished. Write down the specific thing you missed, such as handling an empty result. Rating moves both ways. Judge progress over months by what you can now solve without help, not by one round."), links(["Find a round", "https://codeforces.com/contests"]))
];
