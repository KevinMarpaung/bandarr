import zlib from "zlib"
import { promisify } from "util"

const gzip = promisify(zlib.gzip)
const gunzip = promisify(zlib.gunzip)

/**
 * Kompresi string menggunakan gzip
 * Mengurangi ukuran data hingga 70-80% untuk teks panjang
 */
export async function compressData(data: string): Promise<Buffer> {
  try {
    return await gzip(Buffer.from(data, "utf-8"))
  } catch (error) {
    console.error("[v0] Compression error:", error)
    throw error
  }
}

/**
 * Dekompresi data yang sudah dikompres
 */
export async function decompressData(buffer: Buffer): Promise<string> {
  try {
    const decompressed = await gunzip(buffer)
    return decompressed.toString("utf-8")
  } catch (error) {
    console.error("[v0] Decompression error:", error)
    throw error
  }
}

/**
 * Konversi buffer ke base64 untuk penyimpanan di database
 */
export function bufferToBase64(buffer: Buffer): string {
  return buffer.toString("base64")
}

/**
 * Konversi base64 kembali ke buffer
 */
export function base64ToBuffer(base64: string): Buffer {
  return Buffer.from(base64, "base64")
}

/**
 * Kompresi dan encode ke base64 (untuk database)
 */
export async function compressAndEncode(data: string): Promise<string> {
  const compressed = await compressData(data)
  return bufferToBase64(compressed)
}

/**
 * Decode dari base64 dan dekompresi
 */
export async function decodeAndDecompress(encoded: string): Promise<string> {
  const buffer = base64ToBuffer(encoded)
  return decompressData(buffer)
}

/**
 * Hitung ukuran data sebelum dan sesudah kompresi
 */
export async function calculateCompressionRatio(data: string): Promise<{
  original: number
  compressed: number
  ratio: number
  saved: string
}> {
  const original = Buffer.byteLength(data, "utf-8")
  const compressed = await compressData(data)
  const compressedSize = compressed.length
  const ratio = (((original - compressedSize) / original) * 100).toFixed(2)
  const saved = `${((original - compressedSize) / 1024).toFixed(2)} KB`

  return {
    original,
    compressed: compressedSize,
    ratio: Number.parseFloat(ratio),
    saved,
  }
}
