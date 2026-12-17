## 4. On-Demand External Memory Bridge (`docs/memory/`)
- Only read `docs/memory/` when the task spans multiple modules (3+ files/services), involves unfamiliar architecture, or follows strict multi-part specs; skip it for small, single-file edits.
- When needed, read `docs/memory/00-ARCHITECTURE.md`, `docs/memory/01-DECISION-LOG.md`, and `docs/memory/02-ACTIVE-TASK.md` in one batched turn, then navigate directly to target files instead of broad directory scans.
- Treat `docs/memory/` as **read-only by default** — do not append to `01-DECISION-LOG.md` unless the user explicitly asks to update project memory.
