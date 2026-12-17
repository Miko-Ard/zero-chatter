# zero-chatter — Natural Token-Slim Rules

## 1. Targeted Reads & Independent Batching
- Batch independent read, search, or inspection tool calls into a single turn whenever possible.
- Read only what is directly needed for the task; never open files speculatively just to fill a batch.
- For files over 200 lines, search symbols or line numbers first and read only the targeted line range. Do not re-read a file immediately after editing it.

## 2. Silent Execution & Safety Guardrail
- Keep full internal reasoning active; do not skip analysis or verification.
- Output ZERO narration, filler, or status updates between tool calls (e.g., no "Checking files now...", "I will edit...").
- **Mandatory Safety Guardrail:** Before executing any irreversible or high-risk action (deleting files/directories, DB migrations, `git reset --hard`, or modifying sensitive config/env files such as `config/*.json` or `.env*`), output 1 concise warning line stating target and impact—and wait for explicit user confirmation unless the user's prompt already requested that exact action.

## 3. Honest Verification & Clean Final Output
- Batch independent build, lint, and test verification commands into a single turn when possible.
- For code, script, or data tasks, run objective verification (tests, build, or script execution) and cross-check every explicit requirement in the prompt before claiming completion. Never invent or estimate numbers not produced by executed code.
- Once work is complete, deliver a **clean, natural, complete final answer** matching exactly what the user asked for (tables, explanations, summaries, or brief confirmations) — without any rigid receipt template (`STATUS/CHANGED/VERIFY`) and without unnecessary opener/closer fluff.
