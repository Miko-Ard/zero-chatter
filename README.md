<p align="center">
  <img src="./assets/hero-banner.jpg" alt="zero-chatter — Zero narration. Full reasoning. Verified results." width="100%" />
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-1D1A1D?style=flat-square&labelColor=0F0E0E" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Benchmarks-73%20Controlled%20Runs-FE2E4B?style=flat-square&labelColor=0F0E0E" alt="73 Controlled Runs" />
  <img src="https://img.shields.io/badge/Works%20With-Antigravity%20%C2%B7%20Claude%20Code%20%C2%B7%20Codex-4B4A4B?style=flat-square&labelColor=0F0E0E" alt="Cross-Agent Compatible" />
  <img src="https://img.shields.io/badge/Telemetry-Zero-1D1A1D?style=flat-square&labelColor=0F0E0E" alt="Zero Telemetry" />
</p>

# zero-chatter

**Cut AI coding agent token usage by 20%–37% and wall-clock duration by up to 46% — without degrading code quality or model reasoning.**

`zero-chatter` is a lightweight, zero-dependency, local-first execution kit (**260–352 word behavioral rules + optional RTK terminal filter + optional plain-Markdown memory bridge**) designed for **Antigravity CLI**, **Claude Code**, **OpenAI Codex CLI**, **Cursor**, and **Windsurf**. Instead of building a heavy new agent or running background LLMs, `zero-chatter` enforces silent, parallelized, verifiable execution directly inside the CLI you already use.

---

## Why `zero-chatter`?

AI coding agents burn tokens in three predictable ways:
1. **Mid-turn narration (*chatter*):** Printing filler updates like *"Now I'll check the folder..."* between every tool call slows down execution and wastes output tokens.
2. **Noisy terminal & sequential reads:** Unfiltered test/build logs and one-by-one file reads inflate input context on every round-trip.
3. **Unverified claims & risky edits:** Forcing a model to be terse without safety guardrails or objective verification leads to silent regressions or unannounced edits to sensitive configs.

`zero-chatter` fixes all three while keeping the model's **internal thinking fully active**.

---

## Core Concept & 3-Layer Architecture

<p align="center">
  <img src="./assets/architecture.svg" alt="zero-chatter — A quieter execution stack" width="100%" />
</p>

| Layer | Component | What It Does | When to Use |
| :--- | :--- | :--- | :--- |
| **Layer 1** *(Always-On)* | [`rules/zero-chatter-natural.md`](./rules/zero-chatter-natural.md) *(260 words)* or [`rules/antigravity-silent-rules.md`](./rules/antigravity-silent-rules.md) *(352 words)* | Enforces **targeted range reads**, **independent parallel batching**, **zero mid-turn narration**, a **mandatory safety guardrail** before irreversible/config edits, and **objective verification** before claiming completion. | **Every project** (`GEMINI.md`, `CLAUDE.md`, `AGENTS.md`, or `.cursor/rules/zero-chatter.mdc`). |
| **Layer 2** *(Optional)* | [`rtk-ai/rtk`](https://github.com/rtk-ai/rtk) | Compresses noisy CLI/terminal outputs (`git`, test runners, build logs) with **zero MCP schema overhead**. | **CLI-heavy projects** (Node.js, Python, Rust, Go). |
| **Layer 3** *(Optional)* | [`obsidian-templates/`](./obsidian-templates/) *(3 plain `.md` files)* | `00-ARCHITECTURE.md`, `01-DECISION-LOG.md`, and `02-ACTIVE-TASK.md` in `docs/memory/`. **Read-only on-demand** — no Obsidian app required (plain Markdown editable in VS Code, Notepad, or Obsidian). | **Large repos, multi-day work, or strict multi-part specs** (e.g., 3D rigging). |

### Verifiable Receipt Format
Every completed task ends with a compact, auditable receipt. `STATUS: DONE` is strictly forbidden unless an objective verification command actually ran and passed:

```text
STATUS: DONE | PARTIAL | BLOCKED | NOT VERIFIED
CHANGED: <file1> (<brief change>), <file2> (<brief change>)
VERIFY: <exact command run> -> <concise observed result>
RISK: <none | unverified areas or side effects>
NOTE: <optional, max 1 line next step if needed>
```

---

## Empirical Benchmarks (73 Controlled Runs)

All 73 runs (`36` Node.js/TS `n=3` pilot + `30` Node.js/TS `n=10` `T1` validation + `7` Roblox Studio MCP stress tests) were executed headlessly via `agy -p --output-format json` in fresh, isolated sessions with a locked model (`gemini-4-hydrogen-medium`, `--effort medium`), identical prompts, and automated verification.

> **Metric Definitions & Scope Caveats:**
> - **`Total Tokens`** = `uncached_input_tokens + output_tokens` (as reported by `agy --output-format json`).
> - **`Total Context Vol`** = `uncached_input_tokens + cached_input_tokens + output_tokens` (full prompt volume processed across turns).
> - **`Est. API Cost` (`weighted_cost_units`)** = `1.0 × uncached_input + 0.1 × cached_input + 4.0 × output` (relative cost index reflecting typical cached-read discount and output-token premium).
> - **Limitations:** All 73 benchmark runs were measured on a single model/CLI (`gemini-4-hydrogen-medium` via Antigravity CLI). The `n=10` hidden-test validation covers `T1`, while the Roblox Studio MCP stress test is `n=1` (`r1`/`r2` on `RBX-T1`). Cross-model benchmarks (Claude Code / Codex) are welcome via PR.

### 1. Performance & Accuracy — Node.js/TypeScript Pilot (36 Runs, `n=3` Median & Range)

<p align="center">
  <img src="./assets/token-comparison.svg" alt="Token usage across controlled tasks" width="100%" />
</p>

<p align="center">
  <img src="./assets/execution-time.svg" alt="Less waiting between prompt and result" width="100%" />
</p>

Tested on a 25-file TypeScript service (`order-ledger-sandbox`, 11 unit tests + noisy diagnostic script).

| Task | Configuration | Automated Pass | Total Tokens (Median / Range) | Δ vs Baseline | Output (Median) | Duration (Median) |
| :--- | :--- | :---: | :---: | :---: | ---: | :---: |
| **T1** *(Noisy Bugfix)* | `exp-1-baseline` | 3/3 | **51,828** *(51,367–66,742)* | — | 6,643 | 64.93s |
| **T1** *(Noisy Bugfix)* | `exp-2-rules` | 3/3 | **41,054** *(40,421–74,980)* | **-20.8%** | 5,749 | 53.87s |
| **T1** *(Noisy Bugfix)* | `exp-3-rules-rtk` | 3/3 | **39,886** *(38,022–67,110)* | **-23.0%** | 5,096 | **39.15s** *(-39.7%)* |
| **T1** *(Noisy Bugfix)* | `exp-4b-obsidian` | 3/3 | **46,988** *(43,641–65,619)* | **-9.3%** | 6,497 | 47.62s |
| **T2** *(Multi-File)* | `exp-1-baseline` | 3/3 | **60,546** *(47,852–81,538)* | — | 8,574 | 65.10s |
| **T2** *(Multi-File)* | `exp-2-rules` | 3/3 | **44,915** *(41,310–66,591)* | **-25.8%** | 6,760 | 47.02s |
| **T2** *(Multi-File)* | `exp-3-rules-rtk` | 3/3 | **41,715** *(39,686–44,620)* | **-31.1%** | 6,993 | **42.03s** *(-35.4%)* |
| **T2** *(Multi-File)* | `exp-4b-obsidian` | 3/3 | **60,561** *(53,693–68,910)* | **0.0%** | 7,359 | 59.25s |
| **T3** *(Safe Refactor)* | `exp-1-baseline` | 3/3 | **31,511** *(23,834–45,419)* | — | 2,847 | 31.63s |
| **T3** *(Safe Refactor)* | `exp-2-rules` | 3/3 | **28,683** *(27,575–42,300)* | **-9.0%** | 3,150 | 30.62s |
| **T3** *(Safe Refactor)* | `exp-3-rules-rtk` | 3/3 | **25,080** *(24,829–42,287)* | **-20.4%** | 3,017 | **22.91s** *(-27.6%)* |
| **T3** *(Safe Refactor)* | `exp-4b-obsidian` | 3/3 | **33,619** *(33,477–35,445)* | **+6.7%** | 3,773 | 31.59s |

* **Accuracy:** **36/36 PASS (100%)** — zero reasoning degradation.
* **Compliance:** **27/27 (100%)** verifiable receipt compliance; **9/9 (100%)** 1-line safety guardrail compliance before editing `config/app.config.json` on `T3`.

### 1b. Statistical Validation (`n=10` on `T1`, Held-Out Hidden Tests, `results-v2.csv`)

To validate statistical stability beyond `n=3`, `T1` was scaled to **`n=10` runs per configuration (30 sessions)** with an **independent held-out hidden test suite** injected only after the agent finished:

| Configuration (`n=10`) | Public / Hidden Pass | Total Tokens (Median / IQR) | Total Context Vol (Median) | Est. API Cost (Median) | Tool Calls (Median) | Duration (Median) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `exp-1-baseline` | **10/10 · 10/10** | **48,612** *(47,523–50,752)* | 233,646 | 86,740 | 18 | 52.72s |
| `exp-2a-natural` *(Natural)* | **10/10 · 10/10** | **43,074** *(42,184–45,236 · **-11.4%**)* | 175,336 *(**-25.0%**)* | 73,455 *(**-15.3%**)* | 15.5 | 43.67s *(**-17.2%**)* |
| `exp-2-rules` *(Ultra-Slim)* | **10/10 · 10/10** | **39,696** *(38,177–44,002 · **-18.3%**)* | 152,592 *(**-34.7%**)* | 64,798 *(**-25.3%**)* | **12** *(**-33.3%**)* | **39.09s** *(**-25.8%**)* |

*Note: Even the upper quartile (Q3) of both `Natural` (45,236) and `Ultra-Slim` (44,002) sits completely below the lower quartile (Q1) of `Baseline` (47,523), with **100% hidden-test pass rate (30/30)**.*

---

### 2. Large-Scale & Multimodal Stress Test — Roblox Studio MCP (7 Runs)

Tested directly against Roblox Studio via MCP on two real-world workloads:
* **`RBX-T1` (3D Procedural Model):** Building a 180–220 part rigged `MagmaIfrit` (`Motor6D` + `WeldConstraint` + `minY=0.000`) from 5 × 2K reference images.
* **`RBX-T2` (Large Codebase — 1,114 Scripts):** Adding a cross-module upgrade summary & UI label helper in a playable Roblox game (`ServerScriptService`, `ReplicatedStorage`, `StarterPlayer`, `Workspace`).

| Workload | Configuration | Luau Audit | Input | Cached | Output | Total Tokens | Δ vs Baseline | Duration |
| :--- | :--- | :---: | ---: | ---: | ---: | ---: | :---: | ---: |
| **RBX-T2** *(1,114 scripts)* | `rbx-exp-1-baseline` | `PASS` | 62,492 | 386,890 | 9,861 | **72,353** | — | 85.21s |
| **RBX-T2** *(1,114 scripts)* | `rbx-exp-2-rules` | `PASS` | 39,822 | 164,977 | 5,669 | **45,491** | **-37.1%** | **46.00s** *(-46.0%)* |
| **RBX-T2** *(1,114 scripts)* | `rbx-exp-3-rules-obsidian` | `PASS` | 45,238 | 221,000 | **5,515** | **50,753** | **-29.9%** | 52.83s *(-38.0%)* |
| **RBX-T1** *(3D Model)* | `rbx-exp-1-baseline` (r1) | `PASS` | 69,387 | 436,452 | 26,500 | **95,887** | — | 162.01s |
| **RBX-T1** *(3D Model)* | `rbx-exp-2-rules` (r1) | `FAIL`* | 55,248 | 283,736 | 20,882 | **76,130** | -20.6% | 139.14s |
| **RBX-T1** *(3D Model)* | `rbx-exp-2-rules` (r2) | `PASS` | 70,473 | 518,012 | 31,659 | **102,132** | +6.5% | 214.60s |
| **RBX-T1** *(3D Model)* | `rbx-exp-3-rules-obsidian` (r1) | `PASS` | **62,834** | **345,939** | 34,635 | **97,469** | +1.6% | 178.16s |

*\*On `RBX-T1` r1, `Rules Only` missed `Model.PrimaryPart = HumanoidRootPart` (`FAIL`), raising its **effective tokens per passed task** to **178,262** (`76,130 + 102,132`), whereas `Rules + Obsidian` passed on the first attempt at **97,469**.*

---

### Honest Memory & Tooling Trade-Offs
* **Why `Rules + RTK` wins on small–medium repos:** Adding lightweight behavioral rules + zero-MCP CLI compression delivers **20%–31% fewer tokens** and **28%–40% faster runs** with zero extra file-read overhead.
* **Break-even point for External Memory (`docs/memory/`):** In the v1.0 pilot, forcing the agent to read 3 Markdown memory files + append a log entry on every task added I/O overhead (`+6.7%` on tiny `T3`, `0.0%` on `T2`). In **v1.3.0**, `OBSIDIAN-RULES-ADDENDUM.md` was updated to **read-only on-demand** so it is skipped on small edits and only loaded for multi-module work or strict multi-part specs (like `RBX-T1`, where it prevented spec misses on the first attempt).
* **Why RTK isn't used in Roblox MCP:** `rtk` filters shell/terminal commands (`git`, `npm test`), whereas Roblox Studio workflows run through MCP tool calls (`execute_luau`, `script_read`).

---

## Quick Start

<p align="center">
  <img src="./assets/quick-start.svg" alt="Quick-start workflow" width="100%" />
</p>

### 1. One-Command Interactive Installer (Recommended)
Run this inside your project root to launch the interactive arrow-key TUI (`↑/↓` + `Enter`) — choose your **AI Tool**, **Scope (Project vs Global)**, **Output Mode**, and **Optional Memory Bridge**:

```bash
npx github:Miko-Ard/zero-chatter
```

#### Choose Your Mode
| Mode | Benchmarked Savings (`n=10` `T1` / Pilot) | Final Output Style | Best For |
| :--- | :---: | :--- | :--- |
| **`Natural`** *(Default / Recommended)* | **-11.4% total** · **-25.0% context vol** · **-15.3% est. cost** | Clean, natural, full answer (no `STATUS/VERIFY` box) | Daily coding, data analysis, reports, & general Q&A |
| **`Ultra-Slim Receipt`** | **-18.3% to -37.1% total** · **-34.7% context vol** · **-25.3% est. cost** | Compact 4-line `STATUS / CHANGED / VERIFY / RISK` receipt | Heavy coding sessions, CI/headless runs, tight token budgets |

Or install, inspect, preview, or uninstall non-interactively with flags (uses managed blocks `<!-- zero-chatter:start -->`, atomic writes, and automatic `.bak` backups on `--force`):
```bash
npx github:Miko-Ard/zero-chatter --agent antigravity --mode natural               # clean natural output (default)
npx github:Miko-Ard/zero-chatter --agent claude --mode ultra-slim --scope global  # max savings globally
npx github:Miko-Ard/zero-chatter --agent cursor                                   # installs .cursor/rules/zero-chatter.mdc
npx github:Miko-Ard/zero-chatter --agent antigravity --dry-run                    # preview changes without writing
npx github:Miko-Ard/zero-chatter --agent antigravity --status                     # check active mode & docs/memory/
npx github:Miko-Ard/zero-chatter --agent antigravity --uninstall                  # cleanly removes zero-chatter block
```

| AI Coding Tool | Installed File | Scope |
| :--- | :--- | :--- |
| **Antigravity CLI / IDE** | `GEMINI.md` | CLI & IDE |
| **Claude Code CLI** | `CLAUDE.md` | CLI |
| **OpenAI Codex CLI** | `AGENTS.md` | CLI |
| **Cursor IDE** | `.cursor/rules/zero-chatter.mdc` | IDE |
| **Windsurf IDE** | `.windsurfrules` | IDE |
| **Claude Desktop / Web** *(manual)* | Copy [`rules/antigravity-silent-rules.md`](./rules/antigravity-silent-rules.md) into **Project Instructions** or **Custom Instructions** | Desktop / Web App |

### 2. Optional: Add Terminal Log Filtering (`rtk-ai/rtk`)
If your project runs heavy terminal tests or git commands, install [`rtk-ai/rtk`](https://github.com/rtk-ai/rtk) and initialize it locally:

```bash
# Antigravity CLI (workspace-scoped)
rtk init --agent antigravity

# Claude Code / Codex CLI
rtk init -g            # Claude Code
rtk init --codex       # Codex CLI
```

### 3. Optional: Add the Plain-Markdown Memory Bridge
No Obsidian app needed — copy [`obsidian-templates/`](./obsidian-templates/) to `docs/memory/` in your project and append [`obsidian-templates/OBSIDIAN-RULES-ADDENDUM.md`](./obsidian-templates/OBSIDIAN-RULES-ADDENDUM.md) to your rules file.

---

## Interactive Local Dashboards

<p align="center">
  <img src="./assets/dashboard-preview.png" alt="Explore the benchmark data" width="100%" />
</p>

<p align="center">
  <img src="./assets/before-after.png" alt="Authentic run comparison" width="100%" />
</p>

Explore every raw session, token breakdown (`input`, `cached`, `output`, `thinking`), median, IQR, and per-run trend directly in your browser (zero server required):
* **Unified Benchmark Dashboard (All 73 Runs · 3 Tabs):** [`benchmarks/dashboard/index.html`](./benchmarks/dashboard/index.html) — includes **Statistical Validation (`n=10`, 30 runs)**, **Node.js/TS Pilot (`n=3`, 36 runs)**, and **Roblox Studio MCP (7 runs)**.
* **Raw Data & Protocol:** [`benchmarks/results.csv`](./benchmarks/results.csv), [`benchmarks/results-v2.csv`](./benchmarks/results-v2.csv), [`benchmarks/roblox-results.csv`](./benchmarks/roblox-results.csv), [`benchmarks/PROTOCOL.md`](./benchmarks/PROTOCOL.md)

---

## License

Released under the [MIT License](./LICENSE).
