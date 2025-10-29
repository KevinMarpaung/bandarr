import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"

/**
 * API untuk melihat statistik database
 * Jalankan: curl http://localhost:3000/api/admin/stats
 */
export async function GET() {
  const sql = getDb()

  try {
    // Hitung ukuran tabel
    const tableStats = await sql<{ table_name: string; size_mb: number; rows: number }[]>`
      SELECT
        schemaname || '.' || tablename as table_name,
        ROUND(pg_total_relation_size(schemaname || '.' || tablename) / 1024.0 / 1024.0, 2) as size_mb,
        n_live_tup as rows
      FROM pg_stat_user_tables
      ORDER BY pg_total_relation_size(schemaname || '.' || tablename) DESC
    `

    // Total database size
    const dbSize = await sql<{ size_mb: number }[]>`
      SELECT ROUND(pg_database_size(current_database()) / 1024.0 / 1024.0, 2) as size_mb
    `

    // Kompresi stats
    const compressionStats = await sql<
      { table_name: string; compressed: number; uncompressed: number; ratio: string }[]
    >`
      SELECT
        'profil_desa' as table_name,
        COUNT(CASE WHEN is_compressed = TRUE THEN 1 END) as compressed,
        COUNT(CASE WHEN is_compressed = FALSE OR is_compressed IS NULL THEN 1 END) as uncompressed,
        ROUND(COUNT(CASE WHEN is_compressed = TRUE THEN 1 END)::numeric / COUNT(*) * 100, 2)::text || '%' as ratio
      FROM profil_desa
      UNION ALL
      SELECT
        'sda',
        COUNT(CASE WHEN is_compressed = TRUE THEN 1 END),
        COUNT(CASE WHEN is_compressed = FALSE OR is_compressed IS NULL THEN 1 END),
        ROUND(COUNT(CASE WHEN is_compressed = TRUE THEN 1 END)::numeric / COUNT(*) * 100, 2)::text || '%'
      FROM sda
      UNION ALL
      SELECT
        'agenda',
        COUNT(CASE WHEN is_compressed = TRUE THEN 1 END),
        COUNT(CASE WHEN is_compressed = FALSE OR is_compressed IS NULL THEN 1 END),
        ROUND(COUNT(CASE WHEN is_compressed = TRUE THEN 1 END)::numeric / COUNT(*) * 100, 2)::text || '%'
      FROM agenda
      UNION ALL
      SELECT
        'berita',
        COUNT(CASE WHEN is_compressed = TRUE THEN 1 END),
        COUNT(CASE WHEN is_compressed = FALSE OR is_compressed IS NULL THEN 1 END),
        ROUND(COUNT(CASE WHEN is_compressed = TRUE THEN 1 END)::numeric / COUNT(*) * 100, 2)::text || '%'
      FROM berita
    `

    return NextResponse.json({
      database: {
        total_size_mb: dbSize[0]?.size_mb || 0,
      },
      tables: tableStats,
      compression: compressionStats,
    })
  } catch (error) {
    console.error("[v0] Stats error:", error)
    return NextResponse.json({ error: "Failed to get stats", detail: String(error) }, { status: 500 })
  }
}
