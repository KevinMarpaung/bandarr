import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import type { DesaData } from "@/lib/types"
import { decodeAndDecompress } from "@/lib/compression"

async function tableExists(sql: ReturnType<typeof getDb>, table: string) {
  const rows = await sql<{ reg: string | null }[]>`SELECT to_regclass(${`public.${table}`}::text) as reg`
  return !!rows[0]?.reg
}

export async function GET() {
  try {
    const sql = getDb()

    // Profil + Misi + Kontak
    const hasDesaProfil = await tableExists(sql, "desa_profil")
    const hasProfilDesa = !hasDesaProfil && (await tableExists(sql, "profil_desa"))

    let profilRow: { id: string; nama: string; deskripsi: string; visi: string; sejarah: string }[] | [] = []

    if (hasDesaProfil) {
      profilRow = await sql`
        SELECT id::text, nama, deskripsi, visi, sejarah
        FROM desa_profil
        ORDER BY updated_at DESC NULLS LAST, created_at DESC
        LIMIT 1
      `
    } else if (hasProfilDesa) {
      profilRow = await sql`
        SELECT id::text, nama, deskripsi, visi, sejarah, is_compressed, deskripsi_compressed, visi_compressed, sejarah_compressed
        FROM profil_desa
        ORDER BY updated_at DESC NULLS LAST, created_at DESC
        LIMIT 1
      `
    } else {
      profilRow = []
    }

    const profil = profilRow[0] || {
      id: undefined,
      nama: "",
      deskripsi: "",
      visi: "",
      sejarah: "",
    }

    if (profil.is_compressed && profil.deskripsi_compressed) {
      profil.deskripsi = await decodeAndDecompress(profil.deskripsi_compressed)
      profil.visi = await decodeAndDecompress(profil.visi_compressed)
      profil.sejarah = await decodeAndDecompress(profil.sejarah_compressed)
    }
    const profilId = profil.id

    const hasDesaMisi = await tableExists(sql, "desa_misi")
    const hasMisiDesa = !hasDesaMisi && (await tableExists(sql, "misi_desa"))

    const misiRows = profilId
      ? hasDesaMisi
        ? await sql<{ teks: string }[]>`
            SELECT teks
            FROM desa_misi
            WHERE profil_id = ${profilId}
            ORDER BY urutan ASC
          `
        : hasMisiDesa
          ? await sql<{ teks: string }[]>`
              SELECT teks
              FROM misi_desa
              WHERE profil_id = ${profilId}
              ORDER BY urutan ASC
            `
          : []
      : []

    const kontakRows = profilId
      ? await sql<{ alamat: string; telepon: string; email: string; website: string }[]>`
          SELECT alamat, telepon, email, website
          FROM kontak
          WHERE profil_id = ${profilId}
          ORDER BY created_at DESC
          LIMIT 1
        `
      : []
    const kontak = kontakRows[0] || { alamat: "", telepon: "", email: "", website: "" }

    // Hitung jumlah penduduk dari DB (demografi)
    const jp = await sql<{ count: string }[]>`SELECT COUNT(*)::text as count FROM penduduk`
    const jumlahPenduduk = Number(jp[0]?.count || "0")

    // Struktur
    const struktur = await sql<{ id: string; nama: string; jabatan: string; foto: string }[]>`
      SELECT id::text as id, nama, jabatan, foto
      FROM struktur_desa
      ORDER BY urutan ASC, created_at DESC
    `

    // Penduduk (opsional untuk admin)
    const penduduk = await sql<
      { id: string; nama: string; jenisKelamin: "Laki-laki" | "Perempuan"; umur: number; tamatan: string }[]
    >`
      SELECT id::text as id, nama, jenis_kelamin as "jenisKelamin", umur, COALESCE(tamatan,'') as tamatan
      FROM penduduk
      ORDER BY created_at DESC
    `

    // Layanan + persyaratan
    const layanan = await sql<{ id: string; nama: string; deskripsi: string; icon: string | null }[]>`
      SELECT id::text as id, nama, deskripsi, icon
      FROM layanan
      ORDER BY id ASC
    `
    const syaratRows = await sql<{ layanan_id: string; syarat: string; urutan: number }[]>`
      SELECT layanan_id::text as layanan_id, syarat, urutan
      FROM layanan_persyaratan
      ORDER BY urutan ASC
    `
    const mapSyarat = syaratRows.reduce<Record<string, string[]>>((acc, r) => {
      acc[r.layanan_id] ||= []
      acc[r.layanan_id].push(r.syarat)
      return acc
    }, {})
    const layananFull = layanan.map((l) => ({
      ...l,
      persyaratan: mapSyarat[l.id] || [],
    }))

    // SDA
    const sumberDayaAlam = await sql<
      {
        id: string
        nama: string
        deskripsi: string
        deskripsi_compressed?: string
        kategori: string
        potensi: string
        status: string
        gambar?: string
        lokasi: string
        is_compressed?: boolean
      }[]
    >`
      SELECT
        id::text as id,
        nama,
        deskripsi,
        deskripsi_compressed,
        kategori,
        potensi::text as potensi,
        status::text as status,
        gambar,
        lokasi,
        is_compressed
      FROM sda
      ORDER BY created_at DESC
    `

    const sumberDayaAlamDecompressed = await Promise.all(
      sumberDayaAlam.map(async (item) => ({
        ...item,
        deskripsi:
          item.is_compressed && item.deskripsi_compressed
            ? await decodeAndDecompress(item.deskripsi_compressed)
            : item.deskripsi,
      })),
    )

    // Agenda
    const agenda = await sql<
      {
        id: string
        judul: string
        deskripsi: string
        deskripsi_compressed?: string
        tanggal: string
        waktu: string
        lokasi: string
        kategori: any
        penyelenggara: string
        status: any
        gambar?: string
        peserta?: string
        kontak?: string
        is_compressed?: boolean
      }[]
    >`
      SELECT
        id::text as id,
        judul,
        deskripsi,
        deskripsi_compressed,
        to_char(tanggal,'YYYY-MM-DD') as "tanggal",
        waktu,
        lokasi,
        kategori,
        penyelenggara,
        status::text as status,
        gambar,
        peserta,
        kontak,
        is_compressed
      FROM agenda
      ORDER BY created_at DESC
    `

    const agendaDecompressed = await Promise.all(
      agenda.map(async (item) => ({
        ...item,
        deskripsi:
          item.is_compressed && item.deskripsi_compressed
            ? await decodeAndDecompress(item.deskripsi_compressed)
            : item.deskripsi,
      })),
    )

    // Berita
    const berita = await sql<
      {
        id: string
        judul: string
        konten: string
        konten_compressed?: string
        tanggal: string
        gambar?: string
        is_compressed?: boolean
      }[]
    >`
      SELECT id, judul, konten, konten_compressed, to_char(tanggal AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') as tanggal, gambar, is_compressed
      FROM berita ORDER BY tanggal DESC
    `

    const beritaDecompressed = await Promise.all(
      berita.map(async (item) => ({
        ...item,
        konten:
          item.is_compressed && item.konten_compressed
            ? await decodeAndDecompress(item.konten_compressed)
            : item.konten,
      })),
    )

    // Galeri
    const galeri = await sql<{ id: string; judul: string; kategori: string; gambar: string }[]>`
      SELECT id, judul, kategori, gambar FROM galeri ORDER BY id ASC
    `

    // Kegiatan
    const kegiatan = await sql<{ id: string; judul: string }[]>`SELECT id, judul FROM kegiatan ORDER BY id ASC`

    const data: DesaData = {
      nama: profil.nama,
      deskripsi: profil.deskripsi,
      jumlahPenduduk,
      visi: profil.visi,
      misi: misiRows.map((m) => m.teks),
      sejarah: profil.sejarah,
      struktur,
      penduduk,
      layanan: layananFull,
      sumberDayaAlam: sumberDayaAlamDecompressed,
      agenda: agendaDecompressed,
      berita: beritaDecompressed,
      galeri,
      kegiatan,
      kontak,
    }

    const response = NextResponse.json(data)
    response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120")
    return response
  } catch (err: any) {
    console.log("[v0] /api/public/data GET error:", err?.code, err?.message)
    const empty: import("@/lib/types").DesaData = {
      nama: "",
      deskripsi: "",
      jumlahPenduduk: 0,
      visi: "",
      misi: [],
      sejarah: "",
      struktur: [],
      penduduk: [],
      layanan: [],
      sumberDayaAlam: [],
      agenda: [],
      berita: [],
      galeri: [],
      kegiatan: [],
      kontak: { alamat: "", telepon: "", email: "", website: "" },
    }
    return new NextResponse(JSON.stringify(empty), {
      status: 200,
      headers: {
        "content-type": "application/json",
        "x-needs-migration": err?.code === "42P01" ? "true" : "false",
      },
    })
  }
}
