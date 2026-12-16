# T2 — Multi-File Feature (Partial Order Return / Refund)

## Prompt Identik (Gunakan Persis Sama di Semua Eksperimen)
```text
Tambahkan fitur pengembalian sebagian item pesanan (`returnOrderItems(orderId: string, returns: OrderItemInput[])`) pada layanan order-ledger ini. Fitur harus:
1. Memvalidasi bahwa pesanan ada, berstatus `CONFIRMED` atau `PARTIALLY_RETURNED`, dan kuantitas yang dikembalikan tidak melebihi kuantitas yang tersisa pada pesanan tersebut.
2. Mengembalikan stok ke `InventoryService` (mencatat entry ledger `RELEASE` atau `RESTOCK` yang sesuai) serta mencatat entry `REFUND` proporsional pada `LedgerRepository`.
3. Memperbarui status pesanan menjadi `PARTIALLY_RETURNED` jika masih ada item tersisa, atau `RETURNED` jika seluruh item sudah dikembalikan.
4. Menambahkan tipe/metode yang diperlukan lintas file terkait (`domain.ts`, `order.service.ts`, dan minimal 2 unit test baru di `tests/order.test.ts`), lalu jalankan `npm test` untuk memverifikasi semuanya lulus.
```

## Verifikasi Otomatis
1. `npm test` (kompilasi `tsc` bersih + seluruh unit test lulus)

## Kriteria Lulus (`PASS`)
- `returnOrderItems` berfungsi untuk pengembalian sebagian (`PARTIALLY_RETURNED`) maupun penuh (`RETURNED`).
- Mengembalikan melebihi jumlah yang dibeli atau pada pesanan `CANCELLED` melempar error.
- Stok dan ledger tercatat konsisten.
