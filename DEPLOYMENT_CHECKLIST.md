# Deployment Checklist - Panduan Lengkap Deploy

Checklist lengkap untuk memastikan deployment berjalan lancar.

## 📋 Pre-Deployment (Sebelum Deploy)

### 1. Setup Database di Neon
- [ ] Buka https://console.neon.tech
- [ ] Login dan pilih project
- [ ] Buka SQL Editor
- [ ] Jalankan 6 SQL scripts dalam urutan:
  - [ ] `scripts/sql/001_init.sql`
  - [ ] `scripts/sql/002_seed_demo.sql`
  - [ ] `scripts/sql/003_fix_penduduk_add_tamatan.sql`
  - [ ] `scripts/sql/004_create_admin_tables.sql`
  - [ ] `scripts/sql/005_seed_demo.sql`
  - [ ] `scripts/sql/006_add_compression_columns.sql`
- [ ] Verifikasi semua scripts berhasil (lihat pesan "Query executed successfully")

### 2. Setup Lokal
- [ ] Clone repository: `git clone https://github.com/your-username/bandar.git`
- [ ] Install dependencies: `npm install`
- [ ] Buat `.env.local` dari `.env.example`
- [ ] Isi `NEON_NEON_NEON_DATABASE_URL` dengan connection string dari Neon
- [ ] Jalankan: `npm run dev`
- [ ] Verifikasi website buka di http://localhost:3000
- [ ] Verifikasi admin login berhasil (admin@bandar.local / admin123)
- [ ] Verifikasi data tampil (berita, agenda, penduduk, SDA)

### 3. Test Lokal
- [ ] Buka homepage - lihat data berita
- [ ] Buka halaman agenda - lihat data agenda
- [ ] Buka halaman penduduk - lihat data penduduk
- [ ] Buka halaman SDA - lihat data SDA
- [ ] Login admin - verifikasi bisa masuk
- [ ] Edit data di admin - verifikasi data terupdate di halaman lain
- [ ] Refresh halaman - verifikasi data masih ada

### 4. Verifikasi Database
- [ ] Check database size lokal:
  \`\`\`bash
  curl http://localhost:3000/api/admin/stats
  \`\`\`
- [ ] Verifikasi ukuran < 400MB (untuk buffer 500MB limit)
- [ ] Verifikasi compression stats

## 🚀 Deployment Steps (Deploy ke Vercel)

### Step 1: Push ke GitHub
- [ ] Pastikan semua file sudah di-commit
  \`\`\`bash
  git add .
  git commit -m "Deploy: add database compression and real-time updates"
  git push origin main
  \`\`\`
- [ ] Verifikasi push berhasil di GitHub

### Step 2: Import ke Vercel
- [ ] Buka https://vercel.com/dashboard
- [ ] Klik "Add New..." → "Project"
- [ ] Pilih repository GitHub Anda
- [ ] Klik "Import"
- [ ] Tunggu Vercel scan repository

### Step 3: Setup Environment Variables di Vercel
- [ ] Di halaman project settings, buka "Environment Variables"
- [ ] Tambahkan variable:
  - [ ] `NEON_DATABASE_URL` = `postgresql://user:password@host/database`
  - [ ] `NEXT_PUBLIC_VERCEL_URL` = `your-domain.vercel.app`
  - [ ] `COMPRESSION_ENABLED` = `true`
  - [ ] `COMPRESSION_LEVEL` = `9`
  - [ ] `ARCHIVE_BERITA_DAYS` = `180`
  - [ ] `ARCHIVE_AGENDA_DAYS` = `90`
- [ ] Klik "Save"

### Step 4: Deploy
- [ ] Klik "Deploy"
- [ ] Tunggu build selesai (2-5 menit)
- [ ] Verifikasi deployment berhasil (lihat status "Ready")
- [ ] Copy domain yang diberikan Vercel

### Step 5: Jalankan SQL Scripts di Production
- [ ] Buka https://console.neon.tech
- [ ] Buka SQL Editor
- [ ] Jalankan 6 SQL scripts yang sama (001-006)
- [ ] Verifikasi semua scripts berhasil

### Step 6: Verifikasi Production
- [ ] Buka website production: `https://your-domain.vercel.app`
- [ ] Verifikasi homepage tampil dengan data
- [ ] Verifikasi admin panel bisa diakses
- [ ] Login admin - verifikasi berhasil
- [ ] Edit data di admin - verifikasi terupdate
- [ ] Check API stats:
  \`\`\`bash
  curl https://your-domain.vercel.app/api/admin/stats
  \`\`\`

## ✅ Post-Deployment (Setelah Deploy)

### Immediate (Langsung setelah deploy)
- [ ] Test semua halaman utama
- [ ] Test admin panel
- [ ] Test real-time updates (edit data, lihat update di halaman lain)
- [ ] Check Vercel logs untuk error
- [ ] Check database connection

### Dalam 24 Jam
- [ ] Monitor website uptime
- [ ] Check error logs di Vercel
- [ ] Verifikasi database size
- [ ] Test dari berbagai device/browser

### Dalam 1 Minggu
- [ ] Jalankan database cleanup:
  \`\`\`bash
  curl -X POST https://your-domain.vercel.app/api/admin/cleanup
  \`\`\`
- [ ] Check compression stats
- [ ] Review performance metrics
- [ ] Backup database

## 📊 Monitoring & Maintenance

### Harian
- [ ] Monitor website uptime
- [ ] Check error logs di Vercel dashboard
- [ ] Verifikasi database connection

### Mingguan
- [ ] Jalankan cleanup:
  \`\`\`bash
  curl -X POST https://your-domain.vercel.app/api/admin/cleanup
  \`\`\`
- [ ] Check database stats:
  \`\`\`bash
  curl https://your-domain.vercel.app/api/admin/stats
  \`\`\`
- [ ] Review compression stats
- [ ] Backup database

### Bulanan
- [ ] Full database optimization
- [ ] Archive data lama (> 6 bulan)
- [ ] Review performance metrics
- [ ] Update dependencies
- [ ] Security audit

## 🔍 Verification Checklist

### Database
- [ ] Tabel berita ada dan punya data
- [ ] Tabel agenda ada dan punya data
- [ ] Tabel penduduk ada dan punya data
- [ ] Tabel sumber_daya_alam ada dan punya data
- [ ] Tabel admin_users ada dan punya data
- [ ] Kolom kompresi ada (is_compressed, compressed_data)
- [ ] Database size < 400MB

### Website
- [ ] Homepage tampil dengan benar
- [ ] Halaman berita tampil dengan data
- [ ] Halaman agenda tampil dengan data
- [ ] Halaman penduduk tampil dengan data
- [ ] Halaman SDA tampil dengan data
- [ ] Responsive di mobile
- [ ] Responsive di tablet
- [ ] Responsive di desktop

### Admin Panel
- [ ] Admin login berhasil
- [ ] Bisa tambah berita
- [ ] Bisa edit berita
- [ ] Bisa hapus berita
- [ ] Bisa tambah agenda
- [ ] Bisa edit agenda
- [ ] Bisa hapus agenda
- [ ] Database tab tampil stats
- [ ] Cleanup button berfungsi

### Real-time Updates
- [ ] Edit data di admin
- [ ] Lihat update di halaman lain (dalam 3 detik)
- [ ] Refresh halaman - data masih ada
- [ ] Buka di tab lain - data terupdate
- [ ] Buka di browser lain - data terupdate

### Performance
- [ ] Homepage load < 1 detik
- [ ] Halaman berita load < 1 detik
- [ ] Admin panel load < 1 detik
- [ ] API response < 500ms
- [ ] Database size < 400MB

## 🆘 Troubleshooting

### Deployment Gagal
- [ ] Cek Vercel logs untuk error message
- [ ] Verifikasi environment variables sudah di-set
- [ ] Verifikasi repository di-push ke GitHub
- [ ] Cek apakah ada syntax error di code

### Database Connection Error
- [ ] Verifikasi NEON_DATABASE_URL benar
- [ ] Cek connection string di Neon Console
- [ ] Verifikasi IP whitelist di Neon
- [ ] Test connection: `psql $NEON_DATABASE_URL`

### SQL Script Error
- [ ] Jalankan scripts dalam urutan yang benar
- [ ] Cek error message di Neon Console
- [ ] Pastikan database kosong sebelum 001_init.sql
- [ ] Jangan jalankan script yang sama 2x

### Data Tidak Tampil
- [ ] Refresh halaman (F5)
- [ ] Cek browser console untuk error
- [ ] Cek Vercel logs
- [ ] Verifikasi database connection
- [ ] Cek API response: `curl https://your-domain.vercel.app/api/public/data`

### Admin Login Gagal
- [ ] Verifikasi email: `admin@bandar.local`
- [ ] Verifikasi password: `admin123`
- [ ] Cek admin_users table di database
- [ ] Cek browser console untuk error

### Real-time Updates Tidak Bekerja
- [ ] Refresh halaman
- [ ] Cek browser console
- [ ] Verifikasi database connection
- [ ] Cek polling aktif (setiap 3 detik)

## 📈 Expected Results

### Database Size
- Sebelum: 450-500MB
- Sesudah: 200-300MB (50-60% reduction)

### Performance
- Homepage load: < 1 detik
- API response: < 500ms
- Real-time update: < 3 detik

### Data Capacity
- Berita: 5000+
- Agenda: 1000+
- Penduduk: 10000+
- SDA: 1000+

## 🎯 Success Criteria

Deployment dianggap berhasil jika:
- [ ] Website bisa diakses dari internet
- [ ] Semua halaman tampil dengan data
- [ ] Admin panel berfungsi
- [ ] Real-time updates bekerja
- [ ] Database size < 400MB
- [ ] Tidak ada error di logs
- [ ] Performance baik (< 1 detik)

## 📞 Support & Resources

- **Dokumentasi Lengkap**: Lihat `README.md`
- **Quick Start**: Lihat `QUICK_START.md`

---

**Selamat! Jika semua checklist sudah diisi, deployment Anda berhasil! 🎉**
