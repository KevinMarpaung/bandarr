# ⚡ Quick Start (15 Menit)

Panduan cepat untuk deploy dalam 15 menit.

## 1️⃣ Setup Database (5 Menit)

1. Buka https://console.neon.tech
2. Klik "SQL Editor"
3. Copy-paste dan jalankan 6 SQL scripts dari `scripts/sql/` (001-006)
4. Tunggu semua selesai ✓

## 2️⃣ Setup Lokal (5 Menit)

\`\`\`bash
git clone https://github.com/your-username/bandar.git
cd bandar
npm install
cp .env.example .env.local
# Edit .env.local: isi NEON_NEON_DATABASE_URL dari Neon Console
npm run dev
\`\`\`

Buka: http://localhost:3000
Admin: admin@bandar.local / admin123

## 3️⃣ Deploy ke Vercel (5 Menit)

\`\`\`bash
git add .
git commit -m "Deploy"
git push origin main
\`\`\`

1. Buka https://vercel.com/dashboard
2. Import repository GitHub
3. Add env var: `NEON_DATABASE_URL`
4. Deploy
5. Jalankan 6 SQL scripts di production database (Neon Console)

**Done! Website live! 🎉**

---

**Lihat README.md untuk dokumentasi lengkap**
