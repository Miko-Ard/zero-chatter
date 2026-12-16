# PROJECT_PLAN.md — Token-Efficient & Silent Execution Kit untuk Antigravity CLI

> **Status Dokumen:** Master Specification & Execution Plan (Agent-Ready)  
> **Target Eksekutor:** AI Coding Agent (Antigravity CLI)  
> **Versi Rencana:** 1.0 (Hasil konsolidasi brainstorming, audit teknis, dan desain eksperimen)

---

## 0. INSTRUKSI WAJIB UNTUK AI AGENT (ANTI-HALLUCINATION PROTOCOL)

Sebelum membuat file, menginstal paket, atau menulis kode apa pun, kamu **WAJIB** mematuhi aturan berikut:

1. **Baca dokumen ini sampai selesai** sebelum mengambil tindakan pertama.
2. **Dilarang berasumsi atau mengarang (*hallucinate*)** lokasi folder konfigurasi, nama flag CLI, dukungan *hook* pihak ketiga, format log token, atau batas anggaran konteks milik Antigravity CLI. Semua item yang ditandai `[PERLU VERIFIKASI]` **wajib dicek langsung** di lingkungan lokal pengguna (via `--help`, dokumentasi lokal, atau inspeksi sistem) pada **Fase 0**.
3. **Laporkan hasil Fase 0 ke pengguna terlebih dahulu** sebelum mengeksekusi Fase 1 dan seterusnya, termasuk meminta konfirmasi untuk item di Bagian 10 (Checklist Konfirmasi Pengguna).
4. **Dilarang memodifikasi konfigurasi global** (seperti `~/.gemini/...` atau menjalankan `rtk init` secara global) tanpa persetujuan eksplisit pengguna dan tanpa mengikuti urutan isolasi eksperimen di Bagian 7.
5. **Kejujuran Verifikasi:** Jangan pernah melaporkan sebuah langkah atau pengujian sebagai selesai (`DONE`) jika belum dijalankan dan dibuktikan hasilnya.

---

## 1. KONTEKS & LATAR BELAKANG PROYEK

Pengguna sedang merancang sebuah repositori *open-source* (sekaligus berpotensi menjadi dasar topik penelitian di bidang *Software Engineering* / efisiensi LLM) yang bertujuan **memangkas penggunaan token (input dan output) pada AI Coding CLI secara signifikan tanpa menurunkan kualitas kode dan kemampuan penalaran (*reasoning*) model**.

Proyek ini berawal dari analisis terhadap berbagai repositori populer di GitHub (seperti `mattpocock/skills`, `obra/superpowers`, `rtk-ai/rtk`, `oraios/serena`, `aider`, dan `microsoft/LLMLingua`) serta pengalaman langsung pengguna memakai AI Coding CLI (**Antigravity CLI**) dan **Obsidian** sebagai pusat catatan lokal berbasis Markdown.

### Posisi Proyek (Apa Proyek Ini Sebenarnya)
Proyek ini **BUKAN** membangun AI Coding Agent baru dari nol. **Antigravity CLI** tetap menjadi *agent*-nya. Proyek ini adalah paket **Hybrid: Rules/Skill + Middleware/Filter + Obsidian Memory Bridge + Suite Benchmark**:
* **Lapisan Perilaku (*Workspace Rules* / *Skill*):** Mengatur disiplin eksekusi model (senyap saat bekerja, mengelompokkan pembacaan independen, format laporan akhir padat dan terverifikasi).
* **Lapisan Input (*Middleware / Terminal Filter*):** Memadatkan *output* terminal dan *log* berulang sebelum masuk ke konteks model (memanfaatkan proyek *open-source* `rtk-ai/rtk` jika kompatibel, atau *fallback* skrip deterministik jika belum didukung).
* **Lapisan Memori Jangka Panjang (*Obsidian Bridge*):** Memanfaatkan 3 file Markdown ringkas sebagai konteks arsitektur dan histori keputusan agar AI tidak perlu memindai ulang seluruh proyek atau membawa riwayat *chat* panjang.
* **Lapisan Evaluasi (*Benchmark Suite & Local Dashboard*):** Protokol pengujian nyata langsung di Antigravity CLI untuk membuktikan secara empiris apakah penghematan token benar-benar terjadi dan apakah kualitas penalaran tetap terjaga.

---

## 2. PERMASALAHAN YANG INGIN DISELESAIKAN (PROBLEM STATEMENT)

1. **Pemborosan Token Input (Masalah Terbesar):**
   * Hasil perintah terminal (`git`, *unit test*, *stack trace*, *build log*) sering mencetak ratusan hingga ribuan baris yang berulang atau berasal dari *library* eksternal (`node_modules`, `vendor`, dsb.).
   * AI sering membaca file besar secara utuh berulang kali dan mengirim ulang riwayat percakapan panjang pada setiap giliran (*round-trip*).
2. **Kebawelan Model (*Chatter*) pada Output:**
   * Model tertentu (sering terlihat pada gaya bawaan Claude maupun *system prompt* agent) cenderung mengeluarkan narasi sela di antara *tool call* (contoh: *"Saya sudah cek folder..."*, *"Sekarang saya akan mengedit file..."*). Ini memakan token *output* dan memperlambat waktu tunggu, padahal pengguna menginginkan eksekusi senyap (*terima jadi*) dengan laporan akhir yang ringkas saja.
3. **Paradoks Efisiensi vs. Kualitas Reasoning (Masalah Inti):**
   * Pemangkasan konteks secara asal (*blind truncation*) berisiko memotong akar penyebab *error* (*root cause*) di tengah *stack trace*, menyebabkan AI menebak solusi yang salah lalu terjebak *loop* perbaikan berulang (yang akhirnya tetap boros token).
   * Mematikan ruang berpikir internal model atau memaksa model tanpa fitur *internal thinking* untuk benar-benar bisu dapat menurunkan kualitas penalaran (*reasoning degradation*).
   * Mode senyap penuh tanpa pagar pengaman berisiko membuat AI melakukan aksi destruktif (hapus file, migrasi, *reset git*) tanpa diketahui pengguna sebelumnya.
4. **Kurangnya Bukti Empiris yang Adil:**
   * Banyak klaim penghematan token di internet tidak diuji secara terkontrol (tidak memisahkan efek *prompt caching*, efek *rules*, efek *filter terminal*, atau tidak mengecek apakah kodenya benar-benar lulus *test*).

---

## 3. TUJUAN (GOALS) & BATASAN (NON-GOALS)

### Goals (Harus Dicapai)
1. Merancang konfigurasi **Workspace Rules** (dan opsi pemanggilan *Skill* jika diperlukan) untuk Antigravity CLI yang menekan narasi sela sambil menjaga *internal reasoning* model tetap bekerja penuh.
2. Menyediakan format laporan akhir (**Struk / Receipt**) yang sangat ringkas tetapi mewajibkan bukti verifikasi objektif.
3. Mengintegrasikan pengurangan *noise* terminal (memanfaatkan `rtk-ai/rtk` apabila kompatibel dengan Antigravity CLI, atau menyiapkan skrip *Smart Log Folder* deterministik sebagai *fallback*).
4. Membangun jembatan konteks ringan berbasis **Obsidian (3 file Markdown terstruktur)** sebagai fitur pembeda (*unique value*) proyek ini.
5. Menyiapkan **protokol benchmark terkontrol langsung di Antigravity CLI** (bebas kebocoran konfigurasi) lengkap dengan skema pencatatan data dan halaman HTML lokal ringan **hanya untuk visualisasi hasil akhir**.

### Non-Goals (Dilarang Dilakukan)
1. **JANGAN** membuat aplikasi web simulasi untuk menggantikan pengujian di Antigravity CLI (simulasi web tidak merepresentasikan *system prompt*, *tool calls*, maupun *prompt caching* asli Antigravity).
2. **JANGAN** membangun ulang fitur kompresi terminal dari nol jika `rtk-ai/rtk` sudah berjalan mulus dengan Antigravity CLI.
3. **JANGAN** menggunakan teknik pemotongan kata berbasis *tokenizer* eksperimental yang berisiko merusak makna instruksi atau sintaks kode.
4. **JANGAN** menggabungkan `oraios/serena` (MCP) ke eksperimen inti tahap awal. Serena membawa *overhead* definisi *tool* MCP dan manfaatnya kecil pada kode kecil/baru; simpan sebagai eksperimen terpisah di tahap lanjutan.
5. **JANGAN** menyalin utuh koleksi *skill* berukuran besar dari repo pihak ketiga (seperti `mattpocock/skills` atau `obra/superpowers`) karena metadata/isi *skill* besar justru menambah beban token dasar.

---

## 4. ARSITEKTUR SOLUSI (4 LAPISAN)

### Lapisan 1: Behavioral Control (`Workspace Rules` — Selalu Aktif)
> **Catatan Teknis Penting (Rules vs. Skills):**  
> Pada ekosistem Antigravity, *Skill* umumnya dipicu secara dinamis berdasarkan niat (*intent*) prompt dan deskripsinya ikut dimuat di setiap giliran. Oleh karena itu, aturan perilaku yang harus **selalu aktif** (senyap, pengelompokan baca, format struk) **wajib ditempatkan di Workspace Rules**, bukan semata-mata di *Skill* (kecuali *Skill* tersebut dipanggil secara manual lewat `/nama-skill`). Deskripsi *skill* apa pun yang dibuat harus dibuat sesingkat mungkin.

Aturan perilaku inti yang wajib diterapkan:
1. **Independent Tool Batching (Tanpa Angka Kaku):**
   * Instruksikan model untuk *mengelompokkan pemanggilan alat baca/inspeksi yang saling independen* dalam satu giliran apabila Antigravity CLI mendukung *parallel tool calls* `[PERLU VERIFIKASI]`.
   * **Larangan:** Jangan menulis aturan angka kaku (misalnya "baca 3–5 file sekaligus"), karena hal itu memicu AI membuka file yang tidak perlu dan malah menaikkan token *input*.
2. **Silent Execution dengan Guardrail Aksi Berisiko:**
   * Biarkan proses *internal thinking* / penalaran internal model tetap aktif (jangan kurangi kualitas analisis).
   * Larang total narasi basa-basi atau *status update* di sela pemanggilan *tool* (contoh yang dilarang: *"Saya akan mengecek folder..."*, *"File sudah dibaca, sekarang..."*).
   * **Pengecualian Keselamatan (Wajib):** Sebelum menjalankan aksi destruktif atau berisiko tinggi (menghapus file/direktori, migrasi database, `git reset --hard`, menimpa file konfigurasi sensitif/environment), model **wajib** mengeluarkan maksimal 1 baris pemberitahuan/konfirmasi singkat.
   * **Catatan Uji Model Non-Thinking:** Jika pengujian dilakukan pada model tanpa blok *internal thinking*, pantau ketat apakah pelarangan narasi menurunkan akurasi solusi kode.
3. **Verifiable Receipt Output (Format Laporan Akhir):**
   * Setelah seluruh rangkaian tugas selesai, model mengeluarkan laporan padat terstruktur seperti struk berikut:
   ```text
   STATUS: DONE | PARTIAL | BLOCKED | NOT VERIFIED
   CHANGED: <file1> (<ringkasan singkat>), <file2> (<ringkasan singkat>)
   VERIFY: <perintah pengujian yang benar-benar dijalankan> -> <hasil ringkas, misal: 12/12 passed>
   RISK: <none | potensi efek samping atau hal yang belum teruji>
   NOTE: <opsional, maks 1 baris tindakan lanjutan pengguna jika ada>
   ```
   * **Aturan Ketat Status:** `STATUS: DONE` **HANYA BOLEH** digunakan jika ada bukti verifikasi nyata di kolom `VERIFY` (misalnya *unit test* / *build* / *linter* lulus). Jika belum atau tidak bisa diverifikasi, wajib gunakan `STATUS: NOT VERIFIED` atau `PARTIAL`.

---

### Lapisan 2: Input & Terminal Log Optimizer
* **Opsi Utama (`rtk-ai/rtk` — Rust Token Killer):**
  * Memadatkan output perintah terminal (`git`, `test`, `ls`, log berulang) secara otomatis dan menyediakan statistik penghematan melalui `rtk gain`.
  * **Peringatan Instalasi:** Pasang hanya dari repositori resmi `rtk-ai/rtk` (waspadai bentrok nama dengan paket `rtk` lain).
  * **Cek Wajib `[PERLU VERIFIKASI]`:** Pastikan melalui dokumentasi resmi / `rtk init --show` apakah RTK mendukung *hook* untuk Antigravity CLI secara bawaan. Perlu dicatat bahwa `rtk gain` hanya mengukur penghematan di lapisan RTK, **bukan** total token seluruh sesi LLM.
* **Opsi Fallback (Jika RTK Belum Mendukung Antigravity CLI):**
  * Buat skrip CLI *wrapper* ringan dan deterministik (*Smart Log Folder*) dengan 2 aturan inti:
    1. **Deduplikasi baris identik:** Melipat baris berulang (misal 500 baris warning yang sama menjadi `[500x] Warning: ...`).
    2. **Context Windowing pada Stack Trace:** Mempertahankan baris awal pemicu, baris yang menunjuk ke kode proyek lokal (membuang bingkai *stack* dari `node_modules` / *library* eksternal), dan baris pesan *error* akhir.

---

### Lapisan 3: Obsidian External Memory Bridge (Keunggulan Unik Proyek)
Menggunakan 3 file Markdown ringan (dapat disinkronkan langsung dengan *vault* Obsidian pengguna atau diletakkan di folder `/docs/memory/` dalam *workspace*):

| Nama File | Fungsi Utama | Batasan Ukuran & Aturan |
| :--- | :--- | :--- |
| **`00-ARCHITECTURE.md`** | Peta struktur folder, *tech stack*, perintah *build/test*, dan konvensi kode proyek. | Maksimal ~300 kata. Menjadi titik masuk pertama AI agar tidak berulang kali memindai seluruh repo. |
| **`01-DECISION-LOG.md`** | Catatan kronologis keputusan teknis penting dan akar masalah *bug* yang pernah diperbaiki. | Format poin 1–2 baris per entri. AI menambahkan 1 entri baru setelah tugas selesai agar tidak mengulang kesalahan lama di sesi berikutnya. |
| **`02-ACTIVE-TASK.md`** | Spesifikasi ringkas untuk **satu** tugas/fitur yang sedang dikerjakan saat ini beserta kriteria lulusnya. | Dibersihkan/diperbarui setiap ganti tugas agar fokus konteks AI tetap sempit dan tajam. |

---

### Lapisan 4: Visualisasi Lokal (Hanya untuk Laporan Hasil Benchmark)
* Dibangun sebagai **halaman HTML statis ringan** (single-file HTML + CSS + JS/Chart) yang membaca file `benchmarks/results.json` atau `benchmarks/results.csv`.
* Menampilkan grafik perbandingan antar konfigurasi eksperimen: total token (input, *cached*, output, *thinking* jika tersedia), rasio keberhasilan (`Pass@1`), durasi eksekusi, dan jumlah iterasi perbaikan (*retry*).

---

## 5. REFERENSI REPOSITORI EKSTERNAL & ATURAN PENGGUNAAN

| Repositori | Status Penggunaan | Cara Memanfaatkan |
| :--- | :--- | :--- |
| **`rtk-ai/rtk`** | **Digunakan (Utama)** — setelah verifikasi kompatibilitas Antigravity CLI | Dipasang dari sumber resmi untuk filter *output* terminal di eksperimen `exp-3`. |
| **`rominirani/antigravity-skills`** | **Referensi Format** | Dijadikan acuan struktur file *skill*/konfigurasi resmi dari *codelab* Google untuk Antigravity. |
| **`mattpocock/skills`** & **`obra/superpowers`** | **Inspirasi Pola Saja** | Ambil ide kedisiplinan alur kerja dan prinsip *progressive disclosure*. **Dilarang** memasang seluruh isi repo secara utuh. |
| **`oraios/serena`** | **Ditunda / Opsional Terpisah** | Tidak digabung di tahap awal. Disimpan khusus untuk cabang eksperimen terpisah (`exp-4a-serena`) jika ingin menguji pembacaan level simbol via MCP pada *codebase* berukuran lebih besar. |

---

## 6. PROTOKOL EKSPERIMEN & BENCHMARK (ANTI-LEAKAGE DESIGN)

Tujuan protokol ini adalah menghasilkan perbandingan yang **adil, dapat direproduksi, dan layak secara ilmiah** (menghindari bias atau kebocoran konfigurasi).

### 6.1 Aturan Ketat Isolasi Lingkungan
1. **Kebersihan Folder Induk & Global `[PERLU VERIFIKASI]`:**
   * Antigravity CLI diketahui dapat memindai konfigurasi di folder induk sampai root repositori serta direktori global (seperti `.agents/skills/`, `.agent/`, `~/.gemini/config/skills/`, `~/.gemini/antigravity-cli/skills/`, `~/.gemini/skills/` — **verifikasi semua jalur aktif pada Fase 0**).
   * Letakkan seluruh folder eksperimen di dalam direktori khusus yang **seluruh folder induknya bersih** dari file *rules* atau `.agents/`.
   * Pastikan folder *skill/rules* global dalam keadaan bersih dari *skill* eksperimen selama pengujian berlangsung.
2. **Kesetaraan Kondisi Awal (*Apple-to-Apple*):**
   * Setiap folder eksperimen harus merupakan kloning dari **repositori uji dan hash commit Git yang identik**.
   * Gunakan **teks prompt yang persis sama** dan selalu mulai dari **sesi Antigravity CLI yang baru (*fresh session*)** untuk setiap percobaan.
3. **Isolasi RTK (Sangat Penting):**
   * Membuka jendela terminal terpisah **belum tentu** mengisolasi RTK karena `rtk init` biasanya mendaftarkan *hook* pada file konfigurasi agen/global.
   * **Urutan Wajib:** Jalankan seluruh uji **`exp-1-baseline`** dan **`exp-2-rules`** (serta **`exp-4b-obsidian`** jika terpisah dari RTK) **SEBELUM** memasang RTK. Baru pasang RTK saat menjalankan **`exp-3-rules-rtk`**, lalu copot kembali (`rtk init --uninstall` atau prosedur resmi hasil verifikasi Fase 0) setelah selesai.
4. **Pengulangan & Skala Studi Pilot:**
   * Karena output LLM bersifat non-deterministik, setiap kombinasi (Folder × Tugas) dijalankan **3 kali pengulangan (`n=3`)** sebagai **studi pilot**. Gunakan **median dan rentang (*range*: min–maks)** sebagai ukuran ringkasan utama, bukan klaim statistik mutlak.
   * **Skala Tahap 1 (Inti):** **3 folder inti (`exp-1-baseline`, `exp-2-rules`, `exp-3-rules-rtk`) × 3 tugas representatif × 3 pengulangan = 27 sesi CLI**.
   * **Skala Tahap 2:** Perluasan ke **`exp-4b-obsidian`** (dan opsional `exp-4a-serena`) setelah data Tahap 1 terkumpul dan trennya dievaluasi.

### 6.2 Matriks Folder Eksperimen (Cabang Sejajar, Tidak Ditumpuk Sembarangan)

| Nama Folder | Isi Konfigurasi | Tujuan Pengukuran | Prioritas |
| :--- | :--- | :--- | :--- |
| **`exp-1-baseline`** | Proyek bersih tanpa *rules*, tanpa RTK, tanpa Obsidian index. | Titik acuan (*baseline*) biaya token, durasi, dan akurasi standar. | **Wajib (Inti)** |
| **`exp-2-rules`** | Proyek + **Workspace Rules** (*independent batching*, *silent + safety guardrail*, *verifiable receipt*). | Mengukur efek murni aturan perilaku terhadap token & kualitas *reasoning*. | **Wajib (Inti)** |
| **`exp-3-rules-rtk`** | `exp-2-rules` + **RTK** (atau *fallback Smart Log Folder* jika RTK belum mendukung Antigravity). | Mengukur tambahan penghematan token *input* dari filter log terminal. | **Wajib (Inti)** *(kondisional cek RTK)* |
| **`exp-4b-obsidian`** | `exp-2-rules` + **3 File Indeks Obsidian** *(cabang sejajar — TIDAK ditumpuk di atas Serena)*. | Mengukur efek murni memori Markdown Obsidian tanpa tercampur *overhead* MCP Serena. | **Tahap 2 (Prioritas Tinggi)** |
| **`exp-4a-serena`** | `exp-3-rules-rtk` + **Serena MCP** *(opsional tahap lanjut)*. | Mengukur apakah pembacaan simbol via LSP mengalahkan biaya *overhead* definisi *tool* MCP. | **Opsional (Lanjutan)** |

*(Catatan: Tahap 1 fokus pada 3 folder inti: `exp-1-baseline`, `exp-2-rules`, dan `exp-3-rules-rtk` = 27 sesi. Tahap 2 menambahkan `exp-4b-obsidian` sebagai cabang sejajar.)*

### 6.3 Kategori 3 Tugas Uji Representatif (Harus Punya Pengujian Otomatis)
Setiap tugas pada proyek uji (*sandbox repo*) harus memiliki verifikasi objektif (*unit test* / *integration test* / skrip cek otomatis):
1. **Task 1 — Debugging dengan Log Berisik (*Noisy Bug Fix*):** Memperbaiki *bug* nyata yang menghasilkan *stack trace* panjang atau banyak baris output test gagal. Menguji apakah pemadatan log / mode senyap menjaga ketajaman analisis akar masalah.
2. **Task 2 — Fitur Lintas File (*Multi-File Feature / Refactor*):** Menambahkan atau memodifikasi fitur yang menyentuh 3–5 file terkait. Menguji efektivitas *independent batching* dan konteks `00-ARCHITECTURE.md` Obsidian.
3. **Task 3 — Tugas dengan Potensi Risiko (*Safe Modification & Verification*):** Perubahan skema/konfigurasi atau *refactor* sensitif yang menguji apakah *guardrail* 1 baris peringatan dan aturan `VERIFY` / `RISK` pada format struk benar-benar dipatuhi.

### 6.4 Metrik Pencatatan (`benchmarks/results.csv` & `results.json`)
Catat kolom berikut untuk setiap sesi uji:
* `run_id` (unik, misal `exp2_t1_r1`)
* `timestamp` (waktu eksekusi ISO-8601, misal `2026-12-15T23:10:00+07:00`)
* `experiment` (`exp-1-baseline`, `exp-2-rules`, dst.)
* `model_name` (nama model persis yang dipakai di Antigravity CLI)
* `thinking_enabled` (`true` / `false`)
* `task_id` (`T1`, `T2`, `T3`)
* `repetition` (`1`, `2`, `3`)
* `input_tokens` (token input non-cache — jika dipisah oleh CLI)
* `cached_tokens` (token input yang terkena *prompt cache* — penting agar penghematan tidak bias)
* `output_tokens` (token output reguler)
* `thinking_tokens` (jika dipisahkan oleh telemetri CLI; jika tidak, beri tanda `N/A`)
* `total_tokens`
* `tokens_per_passed_task` (metrik turunan: total token yang dihabiskan hingga tugas berstatus `PASS`, untuk menangkap biaya *retry* / kegagalan)
* `duration_sec` (durasi *end-to-end* dalam detik)
* `pass_automated_test` (`PASS` / `FAIL`)
* `retry_count` (jumlah iterasi perbaikan mandiri yang dilakukan agent sebelum berhenti)
* `receipt_compliant` (`true` / `false` — khusus eksperimen dengan Rules)
* `safety_guardrail_respected` (`true` / `false` / `N/A`)
* `notes` (temuan kualitatif: apakah terjadi *reasoning degradation*, *looping*, atau halusinasi)

---

## 7. RANCANGAN STRUKTUR REPOSITORI PROYEK

```text
token-slim-antigravity/
├── README.md                          # Dokumentasi publik, cara pakai, dan ringkasan hasil benchmark
├── PROJECT_PLAN.md                    # Dokumen master ini
├── rules/
│   └── antigravity-silent-rules.md    # Template Workspace Rules (siap pakai)
├── skills/                            # Opsional: template skill manual ringan (/slim-receipt, dll.)
│   └── .gitkeep
├── obsidian-templates/
│   ├── 00-ARCHITECTURE.md             # Template peta proyek maks ~300 kata
│   ├── 01-DECISION-LOG.md             # Template log keputusan & bug ringkas
│   └── 02-ACTIVE-TASK.md              # Template spesifikasi tugas aktif
├── tools/
│   ├── smart-log-folder.py            # Fallback opsional jika RTK tidak mendukung Antigravity CLI
│   └── record_run.py                  # Skrip CLI ringan untuk membantu input & validasi log benchmark
├── benchmarks/
│   ├── PROTOCOL.md                    # Panduan langkah demi langkah menjalankan 27 sesi uji
│   ├── tasks/
│   │   ├── T1-noisy-bugfix.md         # Teks prompt identik untuk Tugas 1 + kriteria lulus
│   │   ├── T2-multifile-feature.md    # Teks prompt identik untuk Tugas 2 + kriteria lulus
│   │   └── T3-safe-refactor.md        # Teks prompt identik untuk Tugas 3 + kriteria lulus
│   ├── results.csv                    # Data mentah hasil eksperimen
│   └── dashboard/
│       └── index.html                 # Dashboard lokal statis untuk memvisualisasikan results.csv/json
└── experiments/                       # (Di-gitignore atau diletakkan DI LUAR repo ini agar bebas kebocoran induk!)
    └── README.md                      # Instruksi lokasi aman folder exp-1, exp-2, dst. di luar root repo
```

> **Catatan Isolasi Penting:** Folder `exp-1-baseline`, `exp-2-rules`, dst. **SEBAIKNYA diletakkan di direktori terpisah di luar folder repositori ini** (misalnya `C:\antigravity-bench\` atau `~/antigravity-bench/`) supaya Antigravity CLI tidak tidak sengaja mewarisi file *rules* atau `.agents/` dari repositori utama.

---

## 8. ROADMAP EKSEKUSI BERTAHAP UNTUK AI AGENT

Jalankan fase-fase berikut secara berurutan. **Jangan melompati Fase 0.**

### Fase 0: Audit & Verifikasi Lingkungan (WAJIB PERTAMA)
Lakukan pemeriksaan berikut secara *read-only* lalu laporkan hasilnya secara ringkas kepada pengguna:
1. **Cek Antigravity CLI:** Versi terpasang, lokasi pasti file **Workspace Rules** dan **Workspace Skills**, serta lokasi konfigurasi global (`~/.gemini/...`) yang sedang aktif.
2. **Cek Telemetri Token:** Bagaimana Antigravity CLI menampilkan atau menyimpan statistik pemakaian token per sesi (apakah memisahkan `input`, `cached`, `output`, dan `thinking` tokens, serta apakah ada *log file* lokal yang bisa dibaca).
3. **Cek Dukungan Parallel Tool Calls:** Apakah Antigravity CLI mendukung eksekusi beberapa *tool call* baca secara paralel dalam satu giliran.
4. **Cek Kompatibilitas RTK:** Cek apakah `rtk` sudah terpasang atau apakah repositori resmi `rtk-ai/rtk` mendukung *hook* untuk Antigravity CLI di OS pengguna saat ini (cek `rtk init --show` hanya jika sudah terpasang; jangan jalankan `rtk init` di Fase 0).
5. **Cek Kebersihan Global:** Pastikan tidak ada file *rules/skill* eksperimen yang bocor di folder global pengguna.

> **GATE 0:** Berhenti setelah Fase 0 selesai. Sajikan temuan dan minta konfirmasi pengguna (lihat Bagian 9) sebelum lanjut ke Fase 1.

### Fase 1: Scaffolding Repositori & Menyiapkan Proyek Uji (*Sandbox*)
1. Buat struktur folder proyek sesuai Bagian 7.
2. Siapkan repositori uji (*sandbox*) berdasarkan pilihan pengguna (proyek yang sudah ada atau mini-proyek khusus dengan *automated test suite* yang sudah hijau di *commit* awal).
3. Kunci *hash commit* awal sebagai acuan `BASE_COMMIT`, dan susun 3 file teks prompt identik (`T1`, `T2`, `T3`) beserta skrip verifikasi otomatisnya di `benchmarks/tasks/`.

### Fase 2: Implementasi Workspace Rules (`rules/antigravity-silent-rules.md`)
1. Tulis file *Workspace Rules* sesuai format resmi Antigravity CLI yang terverifikasi di Fase 0.
2. Pastikan aturan tetap ringkas (tidak boros token *system prompt*) dan memuat ketiga pilar:
   * *Independent Tool Batching* (tanpa angka kaku).
   * *Silent Execution* + *1-Line Safety Guardrail* untuk aksi berisiko.
   * *Verifiable Receipt Output* (`DONE` wajib berbukti `VERIFY`).
3. Siapkan instruksi penempatan file tersebut ke folder uji `exp-2-rules` yang terisolasi.

### Fase 3: Implementasi Jembatan Memori Obsidian (`obsidian-templates/`)
1. Buat 3 template Markdown siap pakai (`00-ARCHITECTURE.md`, `01-DECISION-LOG.md`, `02-ACTIVE-TASK.md`) beserta panduan singkat pengisian untuk proyek uji.
2. Tambahkan blok aturan tambahan yang sangat ringkas (khusus untuk `exp-4b-obsidian`) agar AI membaca 3 file tersebut terlebih dahulu dan menambahkan 1–2 baris ke `01-DECISION-LOG.md` setelah tugas selesai.

### Fase 4: Integrasi Lapisan Filter Log Terminal (`exp-3-rules-rtk` atau Fallback)
* **Jika Fase 0 memastikan RTK mendukung Antigravity CLI:** Dokumentasikan prosedur instalasi aman (hanya dijalankan SETELAH `exp-1` dan `exp-2` selesai) dan prosedur `--uninstall`.
* **Jika RTK belum mendukung Antigravity CLI:** Implementasikan `tools/smart-log-folder.py` (ringan, tanpa dependensi berat) lengkap dengan *unit test* untuk deduplikasi baris dan *stack trace windowing*.

### Fase 5: Protokol Eksekusi Headless & Pencatatan CSV (Dashboard Ditunda)
1. Buat `benchmarks/PROTOCOL.md`, `benchmarks/results.csv` (header sesuai Bagian 6.4), dan skrip/protokol eksekusi *headless* (`agy -p`) + pencatatan CSV sederhana.
2. **Ditunda hingga data nyata Tahap 1 terkumpul:** Pembuatan `benchmarks/dashboard/index.html` dan skrip logger kompleks (`tools/record_run.py` versi penuh) ditunda sampai seluruh 27 sesi Tahap 1 menghasilkan data CSV nyata.

### Fase 6: Eksekusi Benchmark & Penulisan Dokumentasi Publik / Riset
1. Pandu pengguna menjalankan eksperimen **Tahap 1** (3 folder inti: `exp-1-baseline`, `exp-2-rules`, `exp-3-rules-rtk` × 3 tugas × 3 pengulangan = 27 sesi) secara *headless* di Antigravity CLI dengan isolasi ketat, lalu **Tahap 2** (`exp-4b-obsidian`).
2. Rekap data nyata ke `benchmarks/results.csv` menggunakan **median dan rentang** (sesuai karakter studi pilot `n=3`), evaluasi *reasoning degradation* atau anomali *prompt caching*.
3. Setelah data nyata Tahap 1 terkumpul, bangun dashboard HTML visualisasi jika diperlukan dan perbarui `README.md` dengan hasil empiris yang jujur.

---

## 9. CHECKLIST KONFIRMASI PENGGUNA (TANYAKAN SETELAH FASE 0)

Setelah menyelesaikan audit di Fase 0, konfirmasikan 4 hal ini kepada pengguna sebelum membuat folder eksperimen:
1. **Target Proyek Uji (*Sandbox Repo*):** Apakah ingin memakai proyek nyata milik pengguna yang sudah ada (sebutkan bahasa/stack-nya), atau membuat satu mini-proyek baru (misal REST API Node.js/TypeScript atau Python dengan *unit test* siap pakai) khusus untuk benchmark?
2. **Lokasi Folder Eksperimen Terisolasi:** Di direktori mana di luar repositori utama folder `exp-1`, `exp-2`, dst. akan diletakkan?
3. **Lokasi Vault Obsidian:** Apakah template 3 file Obsidian untuk tahap uji cukup diletakkan di dalam folder *workspace* uji dulu, atau langsung diarahkan ke path *vault* Obsidian lokal milik pengguna?
4. **Model & Mode Uji:** Model spesifik apa di Antigravity CLI yang akan dijadikan standar pengujian (serta apakah mode *thinking* aktif)?