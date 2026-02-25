'use client'

import { Clock, MapPin, UserCheck, UserX } from 'lucide-react'

export interface AttendanceRow {
  userId: string
  fullName: string
  email: string
  role: string
  attendanceId: string | null
  checkInTime: string | null
  checkOutTime: string | null
  checkInLocation: string | null // WKT: "POINT(lng lat)"
  status: 'on_duty' | 'off_duty'
}

interface Props {
  rows: AttendanceRow[]
}

// Parse WKT POINT into lat/lng for a Google Maps link
function parseWktPoint(wkt: string | null): { lat: number; lng: number } | null {
  if (!wkt) return null
  // Format: POINT(lng lat) — PostGIS geography convention
  const match = wkt.match(/POINT\s*\(\s*([-\d.]+)\s+([-\d.]+)\s*\)/i)
  if (!match) return null
  return { lng: parseFloat(match[1]), lat: parseFloat(match[2]) }
}

function formatTime(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function roleBadge(role: string) {
  const map: Record<string, string> = {
    super_admin: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    admin_sekretariat: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    karyawan: 'bg-muted text-muted-foreground',
  }
  return map[role] ?? map['karyawan']
}

export default function AttendanceTable({ rows }: Props) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <UserX className="w-8 h-8 text-muted-foreground/40 mb-2" />
        <p className="text-sm text-muted-foreground">Belum ada data staf.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border/50">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border/50 bg-muted/30">
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">
              Nama
            </th>
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3 hidden sm:table-cell">
              Jabatan
            </th>
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">
              Status
            </th>
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3 hidden md:table-cell">
              Masuk
            </th>
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3 hidden md:table-cell">
              Keluar
            </th>
            <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/30">
          {rows.map((row) => {
            const coords = parseWktPoint(row.checkInLocation)
            const mapsUrl = coords
              ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}`
              : null
            const initials = row.fullName
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()

            return (
              <tr
                key={row.userId}
                className="hover:bg-muted/20 transition-colors"
              >
                {/* Name */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate leading-none">
                        {row.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {row.email}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Role */}
                <td className="px-4 py-3 hidden sm:table-cell">
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${roleBadge(row.role)}`}
                  >
                    {row.role.replace(/_/g, ' ')}
                  </span>
                </td>

                {/* Status */}
                <td className="px-4 py-3">
                  {row.status === 'on_duty' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 px-2.5 py-1 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      On-Duty
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />
                      Off-Duty
                    </span>
                  )}
                </td>

                {/* Check-in */}
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className="flex items-center gap-1 text-xs text-foreground">
                    {row.checkInTime ? (
                      <>
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        {formatTime(row.checkInTime)}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </span>
                </td>

                {/* Check-out */}
                <td className="px-4 py-3 hidden md:table-cell">
                  <span className="flex items-center gap-1 text-xs text-foreground">
                    {row.checkOutTime ? (
                      <>
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        {formatTime(row.checkOutTime)}
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </span>
                </td>

                {/* Action */}
                <td className="px-4 py-3">
                  {row.status === 'on_duty' && mapsUrl ? (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 hover:bg-primary/10 px-2.5 py-1.5 rounded-lg border border-primary/20 transition-all"
                    >
                      <MapPin className="w-3 h-3" />
                      Lihat Lokasi
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground/50">—</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
