-- Menambahkan kolom untuk menyimpan data terkompresi
-- Strategi: Tambah kolom baru, migrate data, kemudian drop kolom lama

-- 1. Tambah kolom compressed untuk tabel dengan teks panjang
ALTER TABLE profil_desa ADD COLUMN IF NOT EXISTS deskripsi_compressed TEXT;
ALTER TABLE profil_desa ADD COLUMN IF NOT EXISTS visi_compressed TEXT;
ALTER TABLE profil_desa ADD COLUMN IF NOT EXISTS sejarah_compressed TEXT;

ALTER TABLE sda ADD COLUMN IF NOT EXISTS deskripsi_compressed TEXT;

ALTER TABLE agenda ADD COLUMN IF NOT EXISTS deskripsi_compressed TEXT;

ALTER TABLE berita ADD COLUMN IF NOT EXISTS konten_compressed TEXT;

-- 2. Tambah kolom untuk tracking kompresi
ALTER TABLE profil_desa ADD COLUMN IF NOT EXISTS is_compressed BOOLEAN DEFAULT FALSE;
ALTER TABLE sda ADD COLUMN IF NOT EXISTS is_compressed BOOLEAN DEFAULT FALSE;
ALTER TABLE agenda ADD COLUMN IF NOT EXISTS is_compressed BOOLEAN DEFAULT FALSE;
ALTER TABLE berita ADD COLUMN IF NOT EXISTS is_compressed BOOLEAN DEFAULT FALSE;

-- 3. Tambah tabel untuk archiving data lama
CREATE TABLE IF NOT EXISTS berita_archive (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  konten TEXT NOT NULL,
  konten_compressed TEXT,
  tanggal TIMESTAMPTZ NOT NULL,
  gambar TEXT,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  is_compressed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS agenda_archive (
  id TEXT PRIMARY KEY,
  judul TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  deskripsi_compressed TEXT,
  tanggal DATE NOT NULL,
  waktu TEXT NOT NULL,
  lokasi TEXT NOT NULL,
  kategori TEXT NOT NULL,
  penyelenggara TEXT NOT NULL,
  status TEXT NOT NULL,
  gambar TEXT,
  peserta TEXT,
  kontak TEXT,
  archived_at TIMESTAMPTZ DEFAULT NOW(),
  is_compressed BOOLEAN DEFAULT FALSE
);

-- 4. Index untuk performa query
CREATE INDEX IF NOT EXISTS idx_berita_archive_tanggal ON berita_archive (tanggal DESC);
CREATE INDEX IF NOT EXISTS idx_agenda_archive_tanggal ON agenda_archive (tanggal DESC);
