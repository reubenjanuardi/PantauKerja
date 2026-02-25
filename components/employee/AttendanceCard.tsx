'use client'

import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { MapPin, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import { clockIn, clockOut } from '@/app/dashboard/employee/actions'

interface AttendanceRecord {
  id: string
  check_in_time: string
  check_out_time: string | null
}

interface Props {
  attendance: AttendanceRecord | null
  isLoading: boolean
  onUpdate: () => void
}

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}j ${m}m ${s}d`
  if (m > 0) return `${m}m ${s}d`
  return `${s}d`
}

function getElapsedSeconds(checkInTime: string) {
  return Math.floor((Date.now() - new Date(checkInTime).getTime()) / 1000)
}

export default function AttendanceCard({ attendance, isLoading, onUpdate }: Props) {
  const [isMutating, setIsMutating] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isClockedIn = !!attendance?.check_in_time && !attendance?.check_out_time
  const isClockedOut = !!attendance?.check_out_time

  // ── Timer ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (isClockedIn && attendance?.check_in_time) {
      setElapsed(getElapsedSeconds(attendance.check_in_time))
      timerRef.current = setInterval(() => {
        setElapsed(getElapsedSeconds(attendance.check_in_time))
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [attendance, isClockedIn])

  // ── Geolocation helper ─────────────────────────────────────────────────────
  const getLocation = (): Promise<{ lat: number; lng: number }> =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Perangkat tidak mendukung GPS.'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            reject(new Error('Izin lokasi ditolak. Aktifkan akses lokasi di pengaturan browser Anda.'))
          } else {
            reject(new Error('Gagal mendapatkan lokasi. Coba lagi.'))
          }
        },
        { timeout: 10000, maximumAge: 0, enableHighAccuracy: true }
      )
    })

  // ── Clock In ───────────────────────────────────────────────────────────────
  const handleClockIn = async () => {
    setIsMutating(true)
    try {
      const { lat, lng } = await getLocation()
      const result = await clockIn(lat, lng)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Clock in berhasil! Selamat bekerja 💪')
        onUpdate()
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Gagal clock in.')
    } finally {
      setIsMutating(false)
    }
  }

  // ── Clock Out ──────────────────────────────────────────────────────────────
  const handleClockOut = async () => {
    if (!attendance?.id) return
    setIsMutating(true)
    try {
      const { lat, lng } = await getLocation()
      const result = await clockOut(attendance.id, lat, lng)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Clock out berhasil! Sampai jumpa 👋')
        onUpdate()
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Gagal clock out.')
    } finally {
      setIsMutating(false)
    }
  }

  // ── Skeleton ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/50 bg-card p-5 animate-pulse">
        <div className="h-4 w-24 bg-muted rounded mb-4" />
        <div className="h-8 w-32 bg-muted rounded mb-6" />
        <div className="h-14 w-full bg-muted rounded-xl" />
      </div>
    )
  }

  // ── Format times ───────────────────────────────────────────────────────────
  const checkInFormatted = attendance?.check_in_time
    ? new Date(attendance.check_in_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : null
  const checkOutFormatted = attendance?.check_out_time
    ? new Date(attendance.check_out_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div
      className={`rounded-2xl border p-5 transition-all duration-300 ${
        isClockedIn
          ? 'border-emerald-400/50 bg-emerald-50/40 dark:bg-emerald-950/20'
          : isClockedOut
          ? 'border-border/50 bg-card'
          : 'border-border/50 bg-card'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center ${
              isClockedIn ? 'bg-emerald-100 dark:bg-emerald-900/40' : 'bg-muted'
            }`}
          >
            <Clock className={`w-4 h-4 ${isClockedIn ? 'text-emerald-600' : 'text-muted-foreground'}`} />
          </div>
          <span className="font-semibold text-foreground text-sm">Absensi</span>
        </div>

        {/* Status badge */}
        <span
          className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
            isClockedIn
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
              : 'bg-muted text-muted-foreground'
          }`}
        >
          {isClockedIn ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              On Duty
            </>
          ) : (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
              Off Duty
            </>
          )}
        </span>
      </div>

      {/* Time info row */}
      {(checkInFormatted || checkOutFormatted) && (
        <div className="flex items-center gap-4 mb-4 text-sm">
          {checkInFormatted && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Masuk: <span className="font-semibold text-foreground">{checkInFormatted}</span></span>
            </div>
          )}
          {checkOutFormatted && (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <XCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>Keluar: <span className="font-semibold text-foreground">{checkOutFormatted}</span></span>
            </div>
          )}
        </div>
      )}

      {/* Elapsed timer */}
      {isClockedIn && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-100/60 dark:bg-emerald-900/30 text-center">
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-0.5">Durasi kerja</p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {formatDuration(elapsed)}
          </p>
        </div>
      )}

      {/* Location note */}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground mb-4">
        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
        Lokasi GPS akan direkam saat absensi
      </p>

      {/* Action button */}
      {!isClockedOut ? (
        <button
          onClick={isClockedIn ? handleClockOut : handleClockIn}
          disabled={isMutating}
          className={`w-full flex items-center justify-center gap-2 font-bold rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
            isClockedIn
              ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25'
              : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25'
          }`}
          style={{ minHeight: 52 }}
        >
          {isMutating ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isClockedIn ? (
            <>
              <XCircle className="w-5 h-5" />
              Clock Out
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Clock In
            </>
          )}
        </button>
      ) : (
        <div className="w-full flex items-center justify-center gap-2 bg-muted text-muted-foreground font-semibold rounded-xl py-3.5 text-sm">
          <CheckCircle2 className="w-4 h-4" />
          Absensi selesai hari ini
        </div>
      )}
    </div>
  )
}
