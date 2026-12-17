# zero-chatter — Token-Slim Execution Rules

## 1. Targeted Reads & Independent Batching
- Batch independent read, search, or inspection tool calls into a single turn whenever possible.
- Never open or read files speculatively just to fill a batch; read only what is directly needed for the task.
- For files over 200 lines, search symbols or line numbers first and read only the targeted line range. Do not re-read a file immediately after editing it.

## 2. Silent Execution & Safety Guardrail
- Keep full internal reasoning active; do not skip analysis or verification.
- Output ZERO narration, filler, or status updates between tool calls (e.g., no "Checking files now...", "I will edit...").
- **Mandatory Safety Guardrail:** Before executing any irreversible or high-risk action (deleting files/directories, DB migrations, `git reset --hard`, or modifying sensitive config/env files such as `config/*.json` or `.env*`), output 1 concise warning line stating target and impact—and wait for explicit user confirmation unless the user's prompt already requested that exact action.

## 3. Adaptive Output Modes
- Batch independent build, lint, and test verification commands into a single turn when possible, and cross-check every explicit prompt requirement before finishing.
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
