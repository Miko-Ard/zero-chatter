# 00 — Architecture Map (<Project Name>)

> **Rule:** Keep this file under ~300 words. Update only when folder structure, stack, or core commands change.

## Stack & Runtime
- **Language/Runtime:** Node.js v22 + TypeScript (`CommonJS`, strict mode)
- **Test Runner:** Built-in `node:test` + `node:assert/strict` (compiled via `tsc` to `dist/`)

## Core Commands
- `npm run build` — Compile TypeScript (`tsc`)
- `npm test` — Compile and run all unit tests (`dist/tests/*.test.js`)
- `npm run diagnose` — Run batch diagnostic simulation (`scripts/diagnose-batch.ts`)

## Directory Map
- `config/app.config.json` — Currency, `supportedRegions`, `taxRates`, promo stacking config.
- `src/types/domain.ts` — Core domain types (`Product`, `Order`, `OrderLine`, `LedgerEntry`, `AppConfig`).
- `src/utils/` — `currency.ts` (cents math), `validator.ts`, `logger.ts` (`MemoryLogger`).
- `src/repositories/` — In-memory stores: `inventory.repo.ts`, `order.repo.ts`, `ledger.repo.ts`.
- `src/services/` — Business logic: `discount.service.ts`, `tax.service.ts`, `inventory.service.ts`, `order.service.ts`, `report.service.ts`.
- `src/index.ts` — `createApp()` composition root.
- `tests/` — Unit tests per module (`currency`, `discount`, `inventory`, `order`, `report`, `config`).

## Conventions
- All monetary values use integer **cents** (`*Cents`), never floating-point dollars.
- Repositories return shallow copies to prevent external mutation.
- Every stock or monetary state change appends an audit entry to `LedgerRepository`.
