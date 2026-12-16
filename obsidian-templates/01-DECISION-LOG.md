# 01 — Decision & Bug Log

> **Rule:** Append 1–2 concise lines per completed task (date, decision/root-cause, files touched). Do not write long essays.

- `[BASE]` Initial architecture uses integer cents (`roundCents`, `applyPercentage`) and in-memory repositories (`src/repositories/*`) wired via `createApp()` in `src/index.ts`.
- `[BASE]` Unit tests use Node's built-in `node:test` compiled to `dist/tests/*.test.js` via `npm test`.
