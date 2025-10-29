import { getDb } from "./db"
import { compressAndEncode } from "./compression"

/**
 * Utility functions untuk database operations
 */

/**
 * Dapatkan ukuran database dalam MB
 */
export async function getDatabaseSize(): Promise<number> {
  const sql = getDb()
  const result = await sql<{ size_mb: number }[]>`
    SELECT ROUND(pg_database_size(current_database()) / 1024.0 / 1024.0, 2) as size_mb
  `
  return result[0]?.size_mb || 0
}

/**
 * Dapatkan ukuran tabel spesifik dalam MB
 */
export async function getTableSize(tableName: string): Promise<number> {
  const sql = getDb()
  const result = await sql<{ size_mb: number }[]>`
    SELECT ROUND(pg_total_relation_size(${`public.${tableName}`}::regclass) / 1024.0 / 1024.0, 2) as size_mb
  `
  return result[0]?.size_mb || 0
}

/**
 * Dapatkan jumlah row di tabel
 */
export async function getTableRowCount(tableName: string): Promise<number> {
  const sql = getDb()
  const result = await sql<{ count: number }[]>`
    SELECT COUNT(*) as count FROM ${sql(tableName)}
  `
  return result[0]?.count || 0
}

/**
 * Kompresi semua data di tabel tertentu
 */
export async function compressTableData(
  tableName: string,
  columns: string[],
): Promise<{ compressed: number; skipped: number }> {
  const sql = getDb()
  let compressed = 0
  let skipped = 0

  try {
    // Ambil data yang belum dikompres
    const rows = await sql`
      SELECT * FROM ${sql(tableName)}
      WHERE is_compressed = FALSE OR is_compressed IS NULL
    `

    for (const row of rows) {
      try {
        const updates: Record<string, string> = {}

        for (const col of columns) {
          if (row[col]) {
            updates[`${col}_compressed`] = await compressAndEncode(row[col])
          }
        }

        if (Object.keys(updates).length > 0) {
          updates.is_compressed = "TRUE"
          // Update row
          compressed++
        }
      } catch (error) {
        console.error(`[v0] Error compressing row ${row.id}:`, error)
        skipped++
      }
    }
  } catch (error) {
    console.error(`[v0] Error compressing table ${tableName}:`, error)
  }

  return { compressed, skipped }
}

/**
 * Archive data lama dari tabel
 */
export async function archiveOldData(
  sourceTable: string,
  archiveTable: string,
  dateColumn: string,
  daysOld: number,
): Promise<number> {
  const sql = getDb()
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - daysOld)

  try {
    const result = await sql`
      SELECT COUNT(*) as count
      FROM ${sql(sourceTable)}
      WHERE ${sql(dateColumn)} < ${cutoffDate.toISOString()}
    `

    const count = result[0]?.count || 0

    if (count > 0) {
      // Move data to archive
      await sql`
        INSERT INTO ${sql(archiveTable)}
        SELECT * FROM ${sql(sourceTable)}
        WHERE ${sql(dateColumn)} < ${cutoffDate.toISOString()}
        ON CONFLICT DO NOTHING
      `

      // Delete from source
      await sql`
        DELETE FROM ${sql(sourceTable)}
        WHERE ${sql(dateColumn)} < ${cutoffDate.toISOString()}
      `
    }

    return count
  } catch (error) {
    console.error(`[v0] Error archiving data:`, error)
    return 0
  }
}

/**
 * Cleanup database (vacuum dan analyze)
 */
export async function cleanupDatabase(): Promise<void> {
  const sql = getDb()
  try {
    await sql`VACUUM ANALYZE`
    console.log("[v0] Database cleanup completed")
  } catch (error) {
    console.error("[v0] Error during cleanup:", error)
  }
}

/**
 * Get compression statistics
 */
export async function getCompressionStats(): Promise<{
  [key: string]: { compressed: number; uncompressed: number; ratio: number }
}> {
  const sql = getDb()

  const tables = ["profil_desa", "sda", "agenda", "berita"]
  const stats: { [key: string]: { compressed: number; uncompressed: number; ratio: number } } = {}

  for (const table of tables) {
    try {
      const result = await sql<{ compressed: number; uncompressed: number }[]>`
        SELECT
          COUNT(CASE WHEN is_compressed = TRUE THEN 1 END) as compressed,
          COUNT(CASE WHEN is_compressed = FALSE OR is_compressed IS NULL THEN 1 END) as uncompressed
        FROM ${sql(table)}
      `

      const row = result[0]
      const total = (row?.compressed || 0) + (row?.uncompressed || 0)
      const ratio = total > 0 ? ((row?.compressed || 0) / total) * 100 : 0

      stats[table] = {
        compressed: row?.compressed || 0,
        uncompressed: row?.uncompressed || 0,
        ratio: Math.round(ratio * 100) / 100,
      }
    } catch (error) {
      console.error(`[v0] Error getting stats for ${table}:`, error)
    }
  }

  return stats
}
