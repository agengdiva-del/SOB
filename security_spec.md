# Security Spec — SOB (Soul of Brother)

## 1. Data Invariants
1. **Identitas Pengguna**: Profil `users/{userId}` hanya boleh dibuat oleh pemilik akun (`uid == request.auth.uid`) dengan peran awal wajib `donatur` dan status `aktif`. Pengguna tidak boleh menaikkan hak akses (`role`) sendiri.
2. **Isolasi Data Pribadi (PII)**: `email`, `phone`, dan `address` disimpan hanya di `users/{userId}`. Koleksi publik (`memberships`, `public_donations`, `disbursements`, `programs`, `stats`) bebas PII.
3. **Batas Minimal Donasi**: Setiap `donation_plans` dan `donations` wajib bernilai `amount >= 5000` (Rupiah, integer aman tanpa pecahan desimal berbahaya).
4. **Anti-Verifikasi Mandiri**: Pengguna hanya dapat membuat transaksi `donations` dengan `paymentStatus == 'menunggu_pembayaran'`. Transisi ke `diverifikasi`, `gagal`, atau `dikembalikan` hanya boleh dilakukan oleh `bendahara`, `admin`, atau `super_admin`.
5. **Integritas Referensi Program**: Pembuatan `donations` wajib memverifikasi keberadaan dokumen `programs/{programId}` melalui `exists()`.
6. **Jejak Audit Kekal**: Koleksi `audit_logs` bersifat append-only (tidak ada `update` atau `delete` bagi siapa pun, termasuk Super Admin).
7. **Penguncian Status Akhir**: Transaksi berstatus `dikembalikan` atau `dibatalkan` tidak dapat diubah oleh donatur.
8. **Kebenaran Waktu Server**: Semua `createdAt` dan `updatedAt` divalidasi dengan `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Role Escalation**: Donatur membuat `users/{uid}` dengan `"role": "super_admin"`.
2. **Shadow Field Injection**: Payload `donations` menyisipkan `"isVerified": true` atau `"bonus": 999`.
3. **Unverified Admin Spoof**: Akun dengan `email: "aluncell@gmail.com"` namun `email_verified: false` mencoba menulis ke `programs`.
4. **Self-Verification Fraud**: Donatur membuat `donations` langsung dengan `"paymentStatus": "diverifikasi"`.
5. **Sub-Minimum Donation**: Payload `donation_plans` dengan `"amount": 1000` (di bawah Rp5.000).
6. **PII Cross-Read**: Donatur A membaca dokumen `users/{donorB}` atau melakukan `list` seluruh `users`.
7. **ID Poisoning**: `create` dokumen `programs` dengan ID sepanjang 1.500 karakter atau mengandung spasi/simbol.
8. **Forged Owner**: Donatur A membuat `donation_plans` dengan `"userId": "donorB"`.
9. **Audit Log Tampering**: Staff mencoba menghapus atau memperbarui dokumen di `audit_logs`.
10. **Orphan Donation**: Membuat `donations` dengan `programId: "program_tidak_ada"`.
11. **Value Poisoning on Update**: Donatur mengupdate `donation_plans.status` dengan tipe boolean `true` atau string 500 karakter.
12. **Client Timestamp Forgery**: Mengirim `createdAt` tahun 2020 pada saat `create` transaksi baru.

## 3. Verifikasi Rule Testing
Seluruh aturan diuji secara statis dengan `@firebase/eslint-plugin-security-rules` dan diaudit per koleksi (Identity Spoofing, State Shortcutting, Resource Poisoning, Value Poisoning, Shadow Update, Email Spoofing, PII Blanket, Query Trust).
