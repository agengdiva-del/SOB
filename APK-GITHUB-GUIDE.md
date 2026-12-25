# Panduan Build APK SOB (Soul of Brother) via GitHub Actions

Repository ini sudah dikonfigurasi dengan **Capacitor** (`capacitor.config.json`) dan workflow otomatis **GitHub Actions** (`.github/workflows/build-apk.yml`) sehingga setiap kali di-push ke GitHub, file `.apk` Android langsung otomatis dibuat.

## Cara Mendapatkan File APK

1. **Sinkronkan / Push ke GitHub** menggunakan tombol **GitHub** di chat atau toolbar AI Studio.
2. Buka repository GitHub Anda → masuk ke tab **Actions**.
3. Workflow **Build Android APK (SOB)** akan berjalan otomatis pada branch `main` (atau klik **Run workflow** untuk menjalankan manual).
4. Tunggu sekitar 3–5 menit hingga tanda centang hijau ✅ muncul.
5. Unduh file `SOB-Soul-of-Brother-v1.0.X-debug.apk` melalui salah satu tempat:
   - Tab **Actions** → klik run terbaru → bagian **Artifacts**, **atau**
   - Menu **Releases** di halaman utama repository GitHub Anda → bagian **Assets**.

## Catatan Opsional: Signed Release APK (untuk Play Store)

Workflow sudah mendukung **Release APK** yang ditandatangani secara otomatis bila Anda menambahkan 4 secret berikut di **GitHub → Settings → Secrets and variables → Actions**:
- `KEYSTORE_BASE64`: Isi file `.jks` / `.keystore` yang dikonversi ke Base64.
- `KEYSTORE_PASSWORD`: Password keystore.
- `KEY_ALIAS`: Nama alias key.
- `KEY_PASSWORD`: Password key.

Jika secret tersebut belum diisi, workflow tetap sukses dan otomatis menghasilkan file **Debug APK** yang langsung bisa dipasang di HP Android.

## Catatan Login Google di Android

Aplikasi ini memakai Firebase Auth Google Sign-In. Pastikan domain `localhost` sudah tercantum di **Firebase Console → Authentication → Settings → Authorized domains** (biasanya aktif secara bawaan). Untuk distribusi Google Play Store dengan pengalaman login native penuh, disarankan menautkan plugin `@capacitor-firebase/authentication` dan mendaftarkan fingerprint SHA-1 / SHA-256 APK Anda di Firebase Console.
