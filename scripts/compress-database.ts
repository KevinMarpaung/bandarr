/**
 * Script untuk mengkompresi data di database
 * Jalankan: npx ts-node scripts/compress-database.ts
 */

import { neon } from "@neondatabase/serverless"
import { compressAndEncode, calculateCompressionRatio } from "@/lib/compression"

const sql = neon(DATABASE_URL)

async function compressProfileData() {
  console.log("[v0] Starting profile data compression...")

  try {
    // Ambil data profil yang belum dikompres
    const profiles = await sql`
      SELECT id, deskripsi, visi, sejarah, is_compressed
      FROM profil_desa
      WHERE is_compressed = FALSE
    `

    for (const profile of profiles) {
      console.log(`[v0] Compressing profile: ${profile.id}`)

      // Kompresi setiap field
      const deskripsiCompressed = await compressAndEncode(profile.deskripsi)
      const visiCompressed = await compressAndEncode(profile.visi)
      const sejarahCompressed = await compressAndEncode(profile.sejarah)

      // Hitung rasio kompresi
      const deskripsiRatio = await calculateCompressionRatio(profile.deskripsi)
      const visiRatio = await calculateCompressionRatio(profile.visi)
      const sejarahRatio = await calculateCompressionRatio(profile.sejarah)

      console.log(`  - Deskripsi: ${deskripsiRatio.ratio}% saved (${deskripsiRatio.saved})`)
      console.log(`  - Visi: ${visiRatio.ratio}% saved (${visiRatio.saved})`)
      console.log(`  - Sejarah: ${sejarahRatio.ratio}% saved (${sejarahRatio.saved})`)

      // Update database
      await sql`
        UPDATE profil_desa
        SET
          deskripsi_compressed = ${deskripsiCompressed},
          visi_compressed = ${visiCompressed},
          sejarah_compressed = ${sejarahCompressed},
          is_compressed = TRUE
        WHERE id = ${profile.id}
      `
    }

    console.log("[v0] Profile compression completed!")
  } catch (error) {
    console.error("[v0] Profile compression error:", error)
  }
}

async function compressSDAData() {
  console.log("[v0] Starting SDA data compression...")

  try {
    const sdaList = await sql`
      SELECT id, deskripsi, is_compressed
      FROM sda
      WHERE is_compressed = FALSE
    `

    for (const sda of sdaList) {
      console.log(`[v0] Compressing SDA: ${sda.nama}`)

      const deskripsiCompressed = await compressAndEncode(sda.deskripsi)
      const ratio = await calculateCompressionRatio(sda.deskripsi)

      console.log(`  - Saved: ${ratio.ratio}% (${ratio.saved})`)

      await sql`
        UPDATE sda
        SET
          deskripsi_compressed = ${deskripsiCompressed},
          is_compressed = TRUE
        WHERE id = ${sda.id}
      `
    }

    console.log("[v0] SDA compression completed!")
  } catch (error) {
    console.error("[v0] SDA compression error:", error)
  }
}

async function compressAgendaData() {
  console.log("[v0] Starting agenda data compression...")

  try {
    const agendaList = await sql`
      SELECT id, deskripsi, is_compressed
      FROM agenda
      WHERE is_compressed = FALSE
    `

    for (const agenda of agendaList) {
      console.log(`[v0] Compressing agenda: ${agenda.judul}`)

      const deskripsiCompressed = await compressAndEncode(agenda.deskripsi)
      const ratio = await calculateCompressionRatio(agenda.deskripsi)

      console.log(`  - Saved: ${ratio.ratio}% (${ratio.saved})`)

      await sql`
        UPDATE agenda
        SET
          deskripsi_compressed = ${deskripsiCompressed},
          is_compressed = TRUE
        WHERE id = ${agenda.id}
      `
    }

    console.log("[v0] Agenda compression completed!")
  } catch (error) {
    console.error("[v0] Agenda compression error:", error)
  }
}

async function compressBeritaData() {
  console.log("[v0] Starting berita data compression...")

  try {
    const beritaList = await sql`
      SELECT id, konten, is_compressed
      FROM berita
      WHERE is_compressed = FALSE
    `

    for (const berita of beritaList) {
      console.log(`[v0] Compressing berita: ${berita.judul}`)

      const kontenCompressed = await compressAndEncode(berita.konten)
      const ratio = await calculateCompressionRatio(berita.konten)

      console.log(`  - Saved: ${ratio.ratio}% (${ratio.saved})`)

      await sql`
        UPDATE berita
        SET
          konten_compressed = ${kontenCompressed},
          is_compressed = TRUE
        WHERE id = ${berita.id}
      `
    }

    console.log("[v0] Berita compression completed!")
  } catch (error) {
    console.error("[v0] Berita compression error:", error)
  }
}

async function archiveOldData() {
  console.log("[v0] Starting data archival...")

  try {
    // Archive berita lebih dari 6 bulan
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const oldBerita = await sql`
      SELECT * FROM berita
      WHERE tanggal < ${sixMonthsAgo.toISOString()}
    `

    for (const berita of oldBerita) {
      const kontenCompressed = await compressAndEncode(berita.konten)

      await sql`
        INSERT INTO berita_archive (id, judul, konten, konten_compressed, tanggal, gambar, is_compressed)
        VALUES (${berita.id}, ${berita.judul}, ${berita.konten}, ${kontenCompressed}, ${berita.tanggal}, ${berita.gambar}, TRUE)
        ON CONFLICT (id) DO NOTHING
      `

      await sql`DELETE FROM berita WHERE id = ${berita.id}`
    }

    console.log(`[v0] Archived ${oldBerita.length} old berita`)

    // Archive agenda yang sudah selesai lebih dari 3 bulan
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)

    const oldAgenda = await sql`
      SELECT * FROM agenda
      WHERE status = 'selesai' AND tanggal < ${threeMonthsAgo.toISOString().split("T")[0]}
    `

    for (const agenda of oldAgenda) {
      const deskripsiCompressed = await compressAndEncode(agenda.deskripsi)

      await sql`
        INSERT INTO agenda_archive (id, judul, deskripsi, deskripsi_compressed, tanggal, waktu, lokasi, kategori, penyelenggara, status, gambar, peserta, kontak, is_compressed)
        VALUES (${agenda.id}, ${agenda.judul}, ${agenda.deskripsi}, ${deskripsiCompressed}, ${agenda.tanggal}, ${agenda.waktu}, ${agenda.lokasi}, ${agenda.kategori}, ${agenda.penyelenggara}, ${agenda.status}, ${agenda.gambar}, ${agenda.peserta}, ${agenda.kontak}, TRUE)
        ON CONFLICT (id) DO NOTHING
      `

      await sql`DELETE FROM agenda WHERE id = ${agenda.id}`
    }

    console.log(`[v0] Archived ${oldAgenda.length} old agenda`)
  } catch (error) {
    console.error("[v0] Archival error:", error)
  }
}

async function main() {
  console.log("[v0] Starting database compression process...\n")

  await compressProfileData()
  await compressSDAData()
  await compressAgendaData()
  await compressBeritaData()
  await archiveOldData()

  console.log("\n[v0] Database compression completed!")
  process.exit(0)
}

main().catch((error) => {
  console.error("[v0] Fatal error:", error)
  process.exit(1)
})
