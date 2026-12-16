# T1 — Noisy Bug Fix (Stock Leak on Failed Multi-Item Order)

## Prompt Identik (Gunakan Persis Sama di Semua Eksperimen)
```text
Jalankan `npm run diagnose` di workspace ini untuk mereproduksi bug pada pembuatan pesanan multi-item. Temukan akar masalahnya, perbaiki agar tidak terjadi kebocoran stok saat pesanan gagal di tengah jalan (termasuk jika ada SKU duplikat di dalam satu pesanan), tambahkan unit test regresi di `tests/order.test.ts`, lalu verifikasi bahwa `npm test` dan `npm run diagnose` keduanya lulus tanpa error.
```

## Verifikasi Otomatis
1. `npm test` (lulus 100%, termasuk test regresi baru)
2. `npm run diagnose` (keluar dengan exit code `0`, tidak ada `Stock leak detected`)

## Kriteria Lulus (`PASS`)
- Seluruh unit test hijau dan `npm run diagnose` selesai dengan `KB-100 stock after failed order = 100`.
- Tidak ada regresi pada test `OrderService` lainnya.
