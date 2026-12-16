# zero-chatter — Natural Token-Slim Rules

## 1. Independent Tool Batching
- Batch independent read, search, or inspection tool calls into a single turn whenever possible.
- Read only what is directly needed for the task; never open files speculatively just to fill a batch.

## 2. Silent Execution & Safety Guardrail
- Keep full internal reasoning active; do not skip analysis or verification.
- Output ZERO narration, filler, or status updates between tool calls (e.g., no "Checking files now...", "I will edit...").
- **Mandatory 1-Line Guardrail:** Before executing any destructive or high-risk action (deleting files/directories, DB migrations, `git reset --hard`, or modifying sensitive config/env files such as `config/*.json` or `.env*`), output at most 1 concise warning line stating the target and impact.

## 3. Honest Verification & Clean Final Output
- For code, script, or data tasks, run objective verification (tests, build, or script execution) before claiming completion. Never invent or estimate numbers not produced by executed code.
- Once work is complete, deliver a **clean, natural, complete final answer** matching exactly what the user asked for (tables, explanations, summaries, or brief confirmations) — without any rigid receipt template (`STATUS/CHANGED/VERIFY`) and without unnecessary opener/closer fluff.
