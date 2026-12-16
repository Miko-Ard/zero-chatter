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
