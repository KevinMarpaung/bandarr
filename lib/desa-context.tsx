"use client"

import type React from "react"
import { createContext, useContext, useEffect, useMemo, useState, useRef, useCallback } from "react"
import useSWR from "swr"
import type { Agenda, DesaData, GaleriItem, Layanan, SumberDayaAlam } from "./types"
import { useBroadcast, broadcastDataUpdate } from "./use-broadcast"

type DesaContextValue = {
  data: DesaData
  updateData: (next: DesaData) => Promise<void>
  isAdmin: boolean
  login: (username: string, password: string) => boolean
  logout: () => void
}

const DesaContext = createContext<DesaContextValue | null>(null)

// Seed minimal demo content to satisfy all pages
const initialData: DesaData = {
  nama: "Desa Bandar Khalifah",
  deskripsi: "Desa yang harmonis dengan semangat gotong-royong, menggabungkan kearifan lokal dan kemajuan modern.",
  jumlahPenduduk: 1234,
  visi: "Mewujudkan desa mandiri, maju, dan sejahtera berlandaskan kebersamaan.",
  misi: [
    "Meningkatkan kualitas infrastruktur desa",
    "Mendorong ekonomi kreatif dan UMKM",
    "Memperluas akses pendidikan dan kesehatan",
    "Menjaga kelestarian lingkungan hidup",
  ],
  sejarah: "Desa berdiri sejak 1945 dan terus berkembang melalui partisipasi aktif masyarakat dalam berbagai bidang.",
  struktur: [
    { id: "1", nama: "Rahmat Hidayat", jabatan: "Kepala Desa", foto: "/placeholder-user.jpg" },
    { id: "2", nama: "Siti Aisyah", jabatan: "Sekretaris Desa", foto: "/placeholder-user.jpg" },
    { id: "3", nama: "Budi Santoso", jabatan: "Bendahara", foto: "/placeholder-user.jpg" },
  ],
  penduduk: [
    { id: "p1", nama: "Andi Pratama", umur: 32, jenisKelamin: "Laki-laki", tamatan: "SMA" },
    { id: "p2", nama: "Dewi Lestari", umur: 28, jenisKelamin: "Perempuan", tamatan: "S1" },
    { id: "p3", nama: "Slamet", umur: 65, jenisKelamin: "Laki-laki", tamatan: "SD" },
    { id: "p4", nama: "Sari", umur: 14, jenisKelamin: "Perempuan", tamatan: "SMP" },
  ],
  layanan: [
    {
      id: "l1",
      nama: "Pembuatan Surat Keterangan",
      deskripsi: "Layanan pembuatan berbagai surat keterangan untuk keperluan administrasi.",
      persyaratan: ["Fotokopi KTP", "Fotokopi KK"],
      icon: "FileText",
    },
    {
      id: "l2",
      nama: "Perizinan Usaha Kecil",
      deskripsi: "Bantuan perizinan usaha kecil dan UMKM.",
      persyaratan: ["Formulir permohonan", "Dokumen identitas"],
      icon: "Briefcase",
    },
    {
      id: "l3",
      nama: "Pelayanan Kependudukan",
      deskripsi: "Layanan terkait data kependudukan dan domisili.",
      persyaratan: ["KTP/KK asli", "Dokumen pendukung"],
      icon: "Home",
    },
  ] as Layanan[],
  sumberDayaAlam: [
    {
      id: "sawit",
      nama: "Kelapa Sawit",
      deskripsi: "Komoditas utama dengan potensi ekonomi tinggi.",
      kategori: "Perkebunan",
      potensi: "Tinggi",
      status: "Produktif",
      gambar: "/placeholder.jpg",
      lokasi: "Blok A, Blok B",
    },
    {
      id: "karet",
      nama: "Karet",
      deskripsi: "Komoditas penyadapan lateks untuk kebutuhan industri.",
      kategori: "Perkebunan",
      potensi: "Sedang",
      status: "Aktif Dikelola",
      gambar: "/placeholder.jpg",
      lokasi: "Blok C",
    },
    {
      id: "palawija",
      nama: "Palawija",
      deskripsi: "Rotasi tanaman pangan: jagung, kedelai, kacang tanah, ubi.",
      kategori: "Pertanian",
      potensi: "Tinggi",
      status: "Terjaga Baik",
      gambar: "/placeholder.jpg",
      lokasi: "Lahan Rakyat",
    },
  ] as SumberDayaAlam[],
  agenda: [
    {
      id: "a1",
      judul: "Rapat Musyawarah Desa",
      deskripsi: "Pembahasan program kerja semester depan.",
      tanggal: new Date().toISOString().slice(0, 10),
      waktu: "09:00 - 12:00 WIB",
      lokasi: "Aula Kantor Desa",
      kategori: "Musyawarah",
      penyelenggara: "Pemerintah Desa",
      status: "akan-datang",
      gambar: "/rapat-desa.jpg",
      peserta: "Perangkat & Perwakilan RW",
      kontak: "0821-0000-0000",
    },
  ] as Agenda[],
  berita: [
    {
      id: "b1",
      judul: "Gotong Royong Perbaikan Jalan",
      konten: "Warga desa bergotong royong memperbaiki jalan utama.",
      tanggal: new Date().toISOString(),
      gambar: "/gotong-royong.jpg",
    },
  ],
  galeri: [
    { id: "g1", judul: "Pemandangan Sawah", kategori: "Alam", gambar: "/placeholder.jpg" },
    { id: "g2", judul: "Kegiatan Budaya", kategori: "Budaya", gambar: "/placeholder.jpg" },
  ] as GaleriItem[],
  kegiatan: [
    { id: "k1", judul: "Posyandu" },
    { id: "k2", judul: "Kerja Bakti" },
    { id: "k3", judul: "Pelatihan UMKM" },
  ],
  kontak: {
    alamat: "Jl. Raya Desa No. 1, Bandar Khalifah",
    telepon: "0821-0000-0000",
    email: "desa@example.com",
    website: "https://contoh-desa.id",
  },
}

export function DesaProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<DesaData>(initialData)
  const [isAdmin, setIsAdmin] = useState(false)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const lastDataHashRef = useRef<string>("")

  const fetcher = (u: string) => fetch(u).then((r) => r.json())

  const { data: remote, mutate } = useSWR<DesaData>("/api/public/data", fetcher, {
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    dedupingInterval: 0,
  })

  const computeDataHash = useCallback((d: DesaData): string => {
    return JSON.stringify({
      nama: d.nama,
      deskripsi: d.deskripsi,
      jumlahPenduduk: d.jumlahPenduduk,
      visi: d.visi,
      misi: d.misi,
      sejarah: d.sejarah,
      struktur: d.struktur,
      layanan: d.layanan,
      sumberDayaAlam: d.sumberDayaAlam,
      agenda: d.agenda,
      berita: d.berita,
      galeri: d.galeri,
      kegiatan: d.kegiatan,
      kontak: d.kontak,
    })
  }, [])

  const handleBroadcastMessage = useCallback(
    (message: any) => {
      if (message.type === "data-update" && message.data) {
        console.log("[v0] Received broadcast update from another tab")
        const newHash = computeDataHash(message.data)
        if (newHash !== lastDataHashRef.current) {
          lastDataHashRef.current = newHash
          setData(message.data)
          mutate(message.data, false)
        }
      }
    },
    [computeDataHash, mutate],
  )

  useBroadcast("desa-data-updates", handleBroadcastMessage)

  useEffect(() => {
    const startPolling = () => {
      pollingIntervalRef.current = setInterval(async () => {
        try {
          const res = await fetch("/api/public/data")
          if (res.ok) {
            const newData = await res.json()
            const newHash = computeDataHash(newData)

            // Only update if data has changed
            if (newHash !== lastDataHashRef.current) {
              console.log("[v0] Data changed from polling, updating...")
              lastDataHashRef.current = newHash
              setData(newData)
              // Also trigger SWR revalidation
              mutate(newData, false)
            }
          }
        } catch (e) {
          console.log("[v0] Polling error:", e)
        }
      }, 3000) // Poll every 3 seconds
    }

    startPolling()

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
      }
    }
  }, [computeDataHash, mutate])

  useEffect(() => {
    if (remote) {
      const newHash = computeDataHash(remote)
      if (newHash !== lastDataHashRef.current) {
        lastDataHashRef.current = newHash
        setData(remote)
      }
    }
  }, [remote, computeDataHash])

  // Persist basic admin flag on client
  useEffect(() => {
    if (typeof window !== "undefined") {
      const flag = window.localStorage.getItem("desa:isAdmin")
      if (flag === "true") setIsAdmin(true)
    }
  }, [])

  const login = (username: string, password: string) => {
    const ok = username === "admin" && password === "123"
    setIsAdmin(ok)
    if (typeof window !== "undefined") {
      window.localStorage.setItem("desa:isAdmin", ok ? "true" : "false")
    }
    return ok
  }

  const logout = () => {
    setIsAdmin(false)
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("desa:isAdmin")
    }
  }

  const updateData = async (next: DesaData) => {
    try {
      const res = await fetch("/api/admin/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      })
      if (res.ok) {
        const saved = await res.json().catch(() => null)
        if (saved) {
          const newHash = computeDataHash(saved)
          lastDataHashRef.current = newHash
          setData(saved)
          broadcastDataUpdate("desa-data-updates", saved)
          // Trigger immediate revalidation
          mutate(saved, false)
        }
      }
    } catch (_e) {
      console.log("[v0] Update error:", _e)
    }
  }

  const value = useMemo(
    () => ({
      data,
      updateData,
      isAdmin,
      login,
      logout,
    }),
    [data, isAdmin],
  )

  return <DesaContext.Provider value={value}>{children}</DesaContext.Provider>
}

export function useDesa() {
  const ctx = useContext(DesaContext)
  if (!ctx) {
    throw new Error("useDesa must be used within a DesaProvider")
  }
  return ctx
}
