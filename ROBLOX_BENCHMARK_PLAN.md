# ROBLOX_BENCHMARK_PLAN.md — Pengujian Skala Besar & 3D Model di Roblox Studio

> **Status:** Draft Rancangan (Menunggu Persetujuan Pengguna)  
> **Target:** Menguji efektivitas `Rules` (`GEMINI.md`) dan `Obsidian Memory` pada 2 beban kerja nyata Roblox Studio: **Visual-Iteratif (3D Model)** dan **Codebase Besar (1.114 Script)**.

---

## 1. Aset & Isolasi Lingkungan

* **Master Place (Pengujian 2):** `D:\Productifity\New folder\project\antigravity-bench\[🎴] Throw A Lucky Card.rbxl` (14 MB, **1.114 script**). Dijadikan **master read-only** — setiap sesi uji menyalin file `.rbxl` baru yang bersih agar proyek asli 100% aman.
* **Referensi Visual (Pengujian 1):** 5 gambar 2K di `D:\Productifity\New folder\project\magma_ifrit\`:
  * `Blocky_magma_ifrit_beast_model_b80b725d_2K.jpg_a23c7e27_2K.jpg`
  * `Blocky_magma_ifrit_beast_model_b80b725d_2K.jpg_ec64c6e9_2K.jpg`
  * `Character_orthographic_left_side…_46408959_2K.jpg`
  * `Character_turnaround_sheet_head_…_a5f0941b_2K.jpg`
  * `Voxel_model_turnaround_sheet_88430b63_2K.jpg`
* **Isolasi Folder Eksperimen:** Diletakkan di `D:\antigravity-bench\roblox\` (terpisah per konfigurasi: `rbx-exp-1-baseline`, `rbx-exp-2-rules`, `rbx-exp-3-rules-obsidian`) agar tidak saling mewarisi `GEMINI.md`.

---

## 2. Matriks Eksperimen (Pilot `n=3`)

Model & effort dikunci sama di semua sesi (misal `gemini-4-hydrogen-medium`, `--effort medium`):

| Konfigurasi | Isi | Tujuan Pengukuran |
| :--- | :--- | :--- |
| **`rbx-exp-1-baseline`** | Tanpa `GEMINI.md`, tanpa `docs/memory/`. | Acuan standar token, durasi, dan kualitas hasil. |
| **`rbx-exp-2-rules`** | `GEMINI.md` (*Independent Batching*, *Silent Execution + 1-Line Guardrail*, *Verifiable Receipt*). | Efek penghematan narasi sela pada puluhan *tool call* MCP Roblox Studio. |
| **`rbx-exp-3-rules-obsidian`** | `GEMINI.md` + 3 file Obsidian di `docs/memory/` (`00-ARCHITECTURE.md`, `01-DECISION-LOG.md`, `02-ACTIVE-TASK.md`). | Menguji apakah memori arsitektur Obsidian **berbalik unggul** pada game 1.114 script & iterasi 3D panjang. |

*(Opsional Tahap Lanjut: `rbx-exp-4-contextmode` jika ingin membandingkan `mksglu/context-mode` untuk memfilter output tree/log panjang).*

---

## 3. Desain Pengujian 1 — Pembuatan 3D Model (`Magma Ifrit`)

* **Skenario:** Pada *Baseplate* kosong, agen membaca 5 gambar referensi di `magma_ifrit/` lalu membangun model blocky/voxel **`Workspace.MagmaIfrit`** secara bertahap (*Torso/Core → Head & Horns → Arms → Legs → Magma/Neon Accents*) via `execute_luau` dan verifikasi `screen_capture`.
* **Peran Obsidian (`rbx-exp-3`):** `00-ARCHITECTURE.md` menyimpan standar skala stud, palet warna/material (Obsidian/Basalt + Neon Orange/Red), dan konvensi penamaan sub-model; `02-ACTIVE-TASK.md` mencatat checklist bagian tubuh agar tidak ada part yang terlewat atau melenceng proporsinya.
* **Verifikasi Objektif Otomatis (Skrip Audit Luau):**
  1. `Workspace.MagmaIfrit` bertipe `Model` dan memiliki `PrimaryPart`.
  2. Jumlah `BasePart >= 20` (mencerminkan detail blocky/voxel).
  3. Semua `BasePart` memiliki `Anchored = true`, ukuran valid (`> 0`), dan *bounding box* berdiri di atas tanah (`Y >= 0`).
  4. `0` error Luau di Console + `screen_capture` akhir tersimpan untuk penilaian visual (skor 1–5).

---

## 4. Desain Pengujian 2 — Codebase Besar (`[🎴] Throw A Lucky Card`, 1.114 Script)

* **Skenario:** Menguji navigasi dan modifikasi pada game Roblox nyata yang memiliki 1.114 script (`ServerScriptService: 18`, `ReplicatedStorage: 35`, `StarterPlayer: 21`, `StarterGui: 6`, `Workspace: 1.034`).
* **Peran Obsidian (`rbx-exp-3`):** `00-ARCHITECTURE.md` memetakan *service* utama, *RemoteEvent/RemoteFunction*, dan *ModuleScript* inti sehingga agen tidak perlu memindai ribuan *Instance* di `Workspace` setiap sesi.
* **Tugas Uji (dipilih/dikunci sebelum eksekusi):**
  * **R2-A (Debugging / Audit):** Menelusuri dan memperbaiki 1 *bug* atau *edge case* nyata lintas `ServerScriptService` & `ReplicatedStorage`, lalu verifikasi lewat `start_stop_play` + `get_console_output` (0 error baru).
  * **R2-B (Fitur Lintas Module):** Menambahkan 1 fitur terukur lintas server–client (misal: sistem statistik/telemetry atau modifier kartu) lengkap dengan skrip uji Luau otomatis.

---

## 5. Metrik Pencatatan (`benchmarks/roblox-results.csv`)

Mencatat kolom yang sama dengan benchmark utama (`run_id`, `timestamp`, `experiment`, `model_name`, `task_id`, `repetition`, `input_tokens`, `cached_tokens`, `output_tokens`, `thinking_tokens`, `total_tokens`, `duration_sec`, `pass_automated_test`, `receipt_compliant`) ditambah:
* `tool_call_count` (jumlah pemanggilan MCP Roblox Studio per sesi)
* `visual_score` (`1–5` khusus Pengujian 1, `N/A` untuk Pengujian 2)

---

## 6. Urutan Eksekusi Bertahap

1. **Persiapan:** Siapkan folder `D:\antigravity-bench\roblox\`, *baseplate* kosong untuk Pengujian 1, dan peta `00-ARCHITECTURE.md` (hasil inspeksi *read-only* dari `ServerScriptService` & `ReplicatedStorage`) untuk Pengujian 2.
2. **Jalankan Pengujian 1 (`Magma Ifrit`)** terlebih dahulu (1× *dry-run* per konfigurasi atau `n=3` sesuai kebutuhan).
3. **Jalankan Pengujian 2 (`Throw A Lucky Card`)** pada salinan `.rbxl` bersih.
4. **Rekap & Visualisasi:** Gabungkan hasilnya ke dashboard HTML untuk melihat perbandingan langsung **Proyek Kecil (25 file) vs Proyek Besar (1.114 script) vs 3D Visual Iteratif**.
