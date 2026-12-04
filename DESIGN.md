<!-- ryux-context:start -->
<!-- product --> Syntrix — Synchronization & Validation Matrix untuk inventory aset jaringan fiber optic (POP, ODC, ODP, ONT, kabel, core). Single source of truth berbasis inventory yang disetujui (approved), bukan monitoring live.
<!-- audience --> Operator jaringan: Superadmin (konsol pusat, approval final), Admin Region (kelola inventory wilayah, validasi), Validator lapangan (mobile, input bukti lapangan). Bukan end-consumer.
<!-- use --> Setiap halaman adalah aplikasi operasional internal. Aksi utama: login, review data aset, approve/reject validasi, kelola master data, lihat topology, audit trail.
<!-- constraints --> Next.js 16 + React 19 + Tailwind v4 + Shadcn UI + Radix UI + Lucide React. PostgreSQL via Hasura di backend. Tema gelap-first dengan light mode. Mobile responsive (Validator pakai app Capacitor terpisah).
<!-- design intent --> Vanguard UI: minimalis, presisi teknis, keterbacaan tinggi untuk operator yang bekerja berjam-jam. Anti-AI-slop.
<!-- ux direction --> Data-dense, efficient, zero dead space. Grid 12-kolom adaptif. Semua kontrol punya focus ring, disabled state, motion-reduce. Optimistic update untuk aksi tulis.
<!-- ui direction --> Token OKLCH di `:root`. Primary crimson Syntrix. Single-level card (tanpa nested bezel). Sentence case untuk semua label. Tabular-nums untuk angka.
<!-- voice and tone --> Presisi teknis, lugas, tanpa hiperbola. Nama domain sendiri (POP, ODC, ODP, ONT, core, splice). Verba aksi untuk tombol.
<!-- motion direction --> Transisi properti spesifik (bukan `transition-all`), durasi 150-200ms, easing `cubic-bezier(0.32,0.72,0,1)` untuk fisika, `ease-out` untuk masuk. `prefers-reduced-motion` wajib dihormati.
<!-- market and locale --> Indonesia (id-ID) sebagai locale utama, dengan dukungan English (en-US). Format mata uang Rupiah tanpa desimal (Rp1.250.000). Tanggal `Intl.DateTimeFormat("id-ID", ...)`.
<!-- ryux-context:end -->

# Syntrix Design Context

Ringkasan konteks untuk RYUX. Dokumen lengkap ada di [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) — wajib dibaca sebelum mengubah UI apa pun.

## Sumber kebenaran

- **Full spec:** [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) — token, pola card/tombol/layout, tipografi, interaksi, animasi, performa, aksesibilitas, QA checklist.
- **Global styles:** [`app/globals.css`](./app/globals.css) — token OKLCH di `:root` / `.dark`, utility kustom.
- **Komponen dasar:** [`components/ui/`](./components/ui/) — Shadcn UI (wajib, tanpa duplikasi).

## Ringkasan aturan kritis

| Aturan | Detail |
|---|---|
| Komponen | Wajib dari `@/components/ui/*` (Shadcn). Dilarang markup `<button>/<input>` mentah di luar. |
| Transisi | Spesifik (`transition-colors`), dilarang `transition-all`. |
| Label | Sentence case, tanpa `uppercase tracking-*` untuk teks fungsional. |
| Fokus | `focus-visible:ring-3 focus-visible:ring-ring/50` instan. |
| Motion | `motion-reduce:*` wajib di setiap `transform`/`animate-*`. |
| Card | Single-level, dilarang card-in-card. |
| Ikon | `lucide-react` saja, dilarang emoji. |
| Warna | Token OKLCH di `:root`, dilarang literal di luar token block. |

## Larangan (anti-slop floor)

- Card-in-card (double-bezel)
- Micro-badge `font-mono text-[9px] uppercase tracking-*`
- Ambient glow orb (`blur-3xl animate-ambient-float`)
- Gradient ungu-biru
- Eyebrow di atas heading
- Emoji sebagai ikon
- `Date.now()` / `Math.random()` di render
- Placeholder menggantikan label

Detail lengkap di [`DESIGN_SYSTEM.md` §1 Larangan Keras](./DESIGN_SYSTEM.md).