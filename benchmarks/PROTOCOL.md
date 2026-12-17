# Protokol Eksekusi Benchmark (Tahap 1 & Tahap 2)

## 1. Parameter Terkunci (Pilot Study `n=3`)
- **BASE_COMMIT:** `14eb119b78a8ca2f593f57b8bb13484e9de04f29`
- **Model:** `gemini-4-hydrogen-medium` (`--effort medium`)
- **Mode Headless:** `agy -p "<prompt>" --model gemini-4-hydrogen-medium --effort medium --mode auto --dangerously-skip-permissions --output-format json`
- **Ukuran Ringkasan:** Median & rentang (*min–max*) per kombinasi `(experiment × task_id)`.

## 2. Urutan Isolasi Wajib (Anti-Leakage)

### Tahap 1A — Tanpa RTK (18 Sesi Selang-Seling)
Pastikan `rtk init --show` berstatus `Hook: not found` sebelum mulai.
Jalankan `exp-1-baseline` dan `exp-2-rules` secara **selang-seling** untuk `rep=1..3` dan `T1..T3` agar efek waktu/kuota terdistribusi merata:

```powershell
node tools/run-benchmark.mjs --phase phase1a
```

### Tahap 1B — Dengan RTK (9 Sesi `exp-3-rules-rtk`)
**HANYA jalankan setelah Tahap 1A selesai seluruhnya (18 sesi tercatat di `benchmarks/results.csv`).**
1. Salin `rules/antigravity-silent-rules.md` ke `D:\antigravity-bench\exp-3-rules-rtk\GEMINI.md`.
2. Masuk ke `D:\antigravity-bench\exp-3-rules-rtk` lalu pasang RTK *workspace-scoped*:
   ```powershell
   Set-Location D:\antigravity-bench\exp-3-rules-rtk
   rtk init --agent antigravity
   ```
3. Jalankan 9 sesi `exp-3-rules-rtk`:
   ```powershell
   Set-Location "D:\Productifity\New folder\project"
   node tools/run-benchmark.mjs --phase phase1b
   ```
4. Setelah selesai, bersihkan RTK jika ingin mengembalikan lingkungan:
   ```powershell
   Set-Location D:\antigravity-bench\exp-3-rules-rtk
   rtk init --agent antigravity --uninstall
   ```

### Tahap 2 — Cabang Obsidian (`exp-4b-obsidian`, 9 Sesi)
Dijalankan setelah data Tahap 1 dievaluasi:
1. Kloning `sandbox-repo` ke `D:\antigravity-bench\exp-4b-obsidian` pada `BASE_COMMIT`.
2. Salin `rules/antigravity-silent-rules.md` + `obsidian-templates/OBSIDIAN-RULES-ADDENDUM.md` ke `GEMINI.md`.
3. Salin 3 template di `obsidian-templates/` ke `D:\antigravity-bench\exp-4b-obsidian\docs\memory\`.

## 3. Uji Coba Tunggal / Dry-Run
Untuk mengetes 1 sesi singkat tanpa menulis ke `results.csv`:
```powershell
node tools/run-benchmark.mjs --dry-run
```
Untuk menjalankan 1 kombinasi spesifik dan mencatat ke `results.csv`:
```powershell
node tools/run-benchmark.mjs --exp exp-1-baseline --task T1 --rep 1
```

---

## 4. Benchmark 2.0 (`n=10` Statistical Validation + Held-Out Hidden Tests)
Untuk reproduksi validasi statistik (`benchmarks/results-v2.csv`) dengan `n=10`, telemetri mendalam (`planner_turns`, `tool_call_count`, `duplicate_file_reads`, `total_context_volume`, `weighted_cost_units`), dan **held-out hidden tests** (`benchmarks/hidden-tests/T1..T3.hidden.test.ts` yang baru disuntikkan setelah agent selesai):

1. Siapkan direktori sandbox (`exp-1-baseline`, `exp-2a-natural`, `exp-2-rules`) di bawah `ZC_BENCH_ROOT` (default: `D:\antigravity-bench`).
2. Jalankan dry-run verifikasi:
   ```powershell
   node tools/run-benchmark-v2.mjs --dry-run --bench-root "D:\antigravity-bench"
   ```
3. Jalankan validasi `T1` (`n=10`, 30 sesi):
   ```powershell
   node tools/run-benchmark-v2.mjs --model gemini-4-hydrogen-medium --effort medium --tasks T1 --reps 10
   ```
4. Definisi metrik di `benchmarks/results-v2.csv`:
   - `total_tokens = uncached_input_tokens + output_tokens`
   - `total_context_volume = uncached_input_tokens + cached_input_tokens + output_tokens`
   - `weighted_cost_units = round(1.0 * uncached_input_tokens + 0.1 * cached_input_tokens + 4.0 * output_tokens)`
