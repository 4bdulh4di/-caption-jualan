# Caption Jualan

## Masalah
Banyak pelaku UMKM jualan lewat WhatsApp dan marketplace, tapi menulis caption, judul produk, dan hashtag untuk setiap barang makan waktu. Hasilnya sering seadanya atau malah berlebihan sehingga tidak sesuai dengan barangnya.

## Solusi
Aplikasi web sederhana: foto produknya, lalu AI (Gemini) membuat caption jualan yang **jujur dan sesuai foto**, siap disalin. Tanpa login dan bisa dipakai dari HP.

## Fitur
- Ambil foto langsung dari kamera atau pilih dari galeri, dengan preview
- Foto dikompres di browser (maks 1024px) agar hemat kuota
- Kolom opsional: nama produk, harga modal (Rp), gaya bahasa (Santai / Formal / Lucu / **Gaya Saya**)
- **Gaya Saya**: tulis gaya bahasa sendiri atau tempel contoh caption buatanmu, lalu AI meniru gayanya (tersimpan otomatis di perangkat)
- Hasil dalam kartu terpisah, masing-masing dengan tombol **Salin**:
  - Nama produk
  - Deskripsi singkat
  - Caption WhatsApp
  - Judul marketplace (maks 70 karakter)
  - 5 hashtag
  - Saran harga jual (hanya jika harga modal diisi)
- Loading state dan pesan error yang ramah
- API key hanya ada di server, tidak pernah dikirim ke browser
- Rate limit per IP (per menit & per hari) supaya kuota Gemini tidak dihabiskan orang lain

## Struktur
```
server.js         # Express + @google/genai (POST /api/caption)
public/           # Frontend: index.html, style.css, app.js
Dockerfile        # node:22-slim, untuk Cloud Run
```

## Menjalankan di lokal
Butuh Node.js 22 atau lebih baru dan API key Gemini dari https://aistudio.google.com/apikey.

```bash
npm install
cp .env.example .env      # lalu isi GEMINI_API_KEY (GEMINI_MODEL opsional)
npm run dev               # memuat .env dan restart otomatis saat file berubah
```
Buka http://localhost:8080.

Atau tanpa file `.env`:
```bash
GEMINI_API_KEY=xxxx npm start
```

| Env | Keterangan |
|---|---|
| `GEMINI_API_KEY` | Wajib. API key Gemini. |
| `GEMINI_MODEL` | Opsional. Default `gemini-3.7-flash`. |
| `PORT` | Opsional. Default `8080` (Cloud Run mengisinya otomatis). |
| `RATE_LIMIT_PER_MINUTE` | Opsional. Maks permintaan per IP per menit. Default `5`. |
| `RATE_LIMIT_PER_DAY` | Opsional. Maks permintaan per IP per hari. Default `50`. |

## Deploy ke Google Cloud Run
```bash
gcloud run deploy caption-jualan \
  --source . \
  --region asia-southeast2 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=xxxx,GEMINI_MODEL=gemini-3.7-flash
```
Cloud Run akan membangun image dari `Dockerfile` lalu memberikan URL publik.

> Lebih aman: simpan API key di Secret Manager lalu gunakan
> `--set-secrets GEMINI_API_KEY=gemini-api-key:latest` sebagai pengganti `--set-env-vars`.
