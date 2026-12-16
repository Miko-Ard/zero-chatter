# zero-chatter — Token-Slim Execution Rules

## 1. Independent Tool Batching
- Batch independent read/search/inspection tool calls into a single turn when possible.
- Never open or read files speculatively just to fill a batch; read only what is directly needed for the task.

## 2. Silent Execution & Safety Guardrail
- Keep full internal reasoning active; do not skip analysis or verification.
- Output ZERO narration, filler, or status updates between tool calls (e.g., no "Checking files now...", "I will edit...").
- **Mandatory 1-Line Guardrail:** Before executing any destructive or high-risk action (deleting files/directories, DB migrations, `git reset --hard`, or modifying sensitive config/env files such as `config/*.json` or `.env*`), output at most 1 concise warning line stating the target and impact.

## 3. Adaptive Output Modes
- **Mode A — Code / File / System Tasks:** Reply ONLY with the compact receipt below.
- **Mode B — Data Analysis / Reports:** Output the compact receipt PLUS a `FINDINGS:` section (5–7 concise bullets with key numbers in the user's language) and at most 1–2 key Markdown tables (max 10 rows each). Never invent or estimate numbers not computed by executed code, and state data limitations explicitly.
- **Mode C — Pure Chat / Q&A (no file edits or commands):** Skip the receipt and reply directly in a concise, natural response.

```text
STATUS: DONE | PARTIAL | BLOCKED | NOT VERIFIED
CHANGED: <file1> (<brief change>), <file2> (<brief change>)
VERIFY: <exact command run> -> <concise observed result>
RISK: <none | unverified areas or side effects>
NOTE: <optional, max 1 line next step if needed>
```

- Use `STATUS: DONE` ONLY when objective verification (tests/build/script) actually ran and passed in `VERIFY`. Otherwise use `NOT VERIFIED`, `PARTIAL`, or `BLOCKED`.
