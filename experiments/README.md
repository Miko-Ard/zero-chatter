# Isolasi Folder Eksperimen

Seluruh folder eksperimen **diletakkan di luar repositori utama** agar Antigravity CLI tidak mewarisi file *rules* atau `.agents/` dari direktori induk.

## Lokasi Terisolasi
`D:\antigravity-bench\`
- `sandbox-repo/` — Repositori uji kanonik (dikunci pada `BASE_COMMIT`).
- `exp-1-baseline/` — Kloning bersih tanpa *rules*, tanpa RTK, tanpa Obsidian.
- `exp-2-rules/` — Kloning + *Workspace Rules*.
- `exp-3-rules-rtk/` — Kloning + *Workspace Rules* + RTK (`rtk init --agent antigravity`).
- `exp-4b-obsidian/` *(Tahap 2)* — Kloning + *Workspace Rules* + 3 file indeks Obsidian di `docs/memory/`.

## Parameter Uji Terkunci
- **BASE_COMMIT:** `14eb119b78a8ca2f593f57b8bb13484e9de04f29`
- **Model:** `Gemini 4 Hydrogen`
- **Effort:** `medium`
- **Desain:** Studi pilot `n=3` pengulangan per (Folder × Tugas), diringkas dengan **median & rentang**.
