import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { compressAndEncode } from "@/lib/compression"

/**
 * API untuk cleanup dan kompresi database
 * Jalankan: curl -X POST http://localhost:3000/api/admin/cleanup
 */
export async function POST() {
  const sql = getDb()

  try {
    console.log("[v0] Starting database cleanup and compression...")

    // 1. Archive berita lama (> 6 bulan)
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

    const oldBerita = await sql<{ id: string; judul: string; konten: string; tanggal: string; gambar?: string }[]>`
      SELECT id, judul, konten, tanggal, gambar
      FROM berita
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

    // 2. Archive agenda selesai (> 3 bulan)
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    const threeMonthsAgoStr = threeMonthsAgo.toISOString().split("T")[0]

    const oldAgenda = await sql<
      {
        id: string
        judul: string
        deskripsi: string
        tanggal: string
        waktu: string
        lokasi: string
        kategori: string
        penyelenggara: string
        status: string
        gambar?: string
        peserta?: string
        kontak?: string
      }[]
    >`
      SELECT id, judul, deskripsi, tanggal, waktu, lokasi, kategori, penyelenggara, status, gambar, peserta, kontak
      FROM agenda
      WHERE status = 'selesai' AND tanggal < ${threeMonthsAgoStr}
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

    // 3. Kompresi data yang belum dikompres
    const uncompressedProfiles = await sql<{ id: string; deskripsi: string; visi: string; sejarah: string }[]>`
      SELECT id, deskripsi, visi, sejarah
      FROM profil_desa
      WHERE is_compressed = FALSE OR is_compressed IS NULL
    `

    for (const profile of uncompressedProfiles) {
      const deskripsiCompressed = await compressAndEncode(profile.deskripsi)
      const visiCompressed = await compressAndEncode(profile.visi)
      const sejarahCompressed = await compressAndEncode(profile.sejarah)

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

    console.log(`[v0] Compressed ${uncompressedProfiles.length} profiles`)

    // 4. Kompresi SDA yang belum dikompres
    const uncompressedSDA = await sql<{ id: string; deskripsi: string }[]>`
      SELECT id, deskripsi
      FROM sda
      WHERE is_compressed = FALSE OR is_compressed IS NULL
    `

    for (const sda of uncompressedSDA) {
      const deskripsiCompressed = await compressAndEncode(sda.deskripsi)

      await sql`
        UPDATE sda
        SET deskripsi_compressed = ${deskripsiCompressed}, is_compressed = TRUE
        WHERE id = ${sda.id}
      `
    }

    console.log(`[v0] Compressed ${uncompressedSDA.length} SDA`)

    // 5. Kompresi agenda yang belum dikompres
    const uncompressedAgenda = await sql<{ id: string; deskripsi: string }[]>`
      SELECT id, deskripsi
      FROM agenda
      WHERE is_compressed = FALSE OR is_compressed IS NULL
    `

    for (const agenda of uncompressedAgenda) {
      const deskripsiCompressed = await compressAndEncode(agenda.deskripsi)

      await sql`
        UPDATE agenda
        SET deskripsi_compressed = ${deskripsiCompressed}, is_compressed = TRUE
        WHERE id = ${agenda.id}
      `
    }

    console.log(`[v0] Compressed ${uncompressedAgenda.length} agenda`)

    // 6. Kompresi berita yang belum dikompres
    const uncompressedBerita = await sql<{ id: string; konten: string }[]>`
      SELECT id, konten
      FROM berita
      WHERE is_compressed = FALSE OR is_compressed IS NULL
    `

    for (const berita of uncompressedBerita) {
      const kontenCompressed = await compressAndEncode(berita.konten)

      await sql`
        UPDATE berita
        SET konten_compressed = ${kontenCompressed}, is_compressed = TRUE
        WHERE id = ${berita.id}
      `
    }

    console.log(`[v0] Compressed ${uncompressedBerita.length} berita`)

    // 7. Vacuum database untuk reclaim space
    await sql`VACUUM ANALYZE`

    console.log("[v0] Database cleanup completed!")

    return NextResponse.json({
      success: true,
      archived: {
        berita: oldBerita.length,
        agenda: oldAgenda.length,
      },
      compressed: {
        profiles: uncompressedProfiles.length,
        sda: uncompressedSDA.length,
        agenda: uncompressedAgenda.length,
        berita: uncompressedBerita.length,
      },
    })
  } catch (error) {
    console.error("[v0] Cleanup error:", error)
    return NextResponse.json({ error: "Cleanup failed", detail: String(error) }, { status: 500 })
  }
}
