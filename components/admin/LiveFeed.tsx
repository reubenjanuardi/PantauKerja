'use client'

import { useEffect, useRef } from 'react'
import {
  FileText,
  Wrench,
  Shield,
  Package,
  Sparkles,
  Clock,
} from 'lucide-react'

export interface FeedReport {
  id: string
  content: string
  category: string
  created_at: string
  profiles: {
    full_name: string | null
    email: string
  } | null
}

interface Props {
  reports: FeedReport[]
}

// ── Category config ────────────────────────────────────────────────────────────
const CATEGORY_CONFIG: Record<
  string,
  { icon: React.ElementType; color: string; bg: string; dot: string }
> = {
  Umum: {
    icon: FileText,
    color: 'text-slate-600',
    bg: 'bg-slate-100 dark:bg-slate-800/60',
    dot: 'bg-slate-400',
  },
  Kebersihan: {
    icon: Sparkles,
    color: 'text-sky-600',
    bg: 'bg-sky-100 dark:bg-sky-900/40',
    dot: 'bg-sky-500',
  },
  Keamanan: {
    icon: Shield,
    color: 'text-amber-700',
    bg: 'bg-amber-100 dark:bg-amber-900/40',
    dot: 'bg-amber-500',
  },
  Logistik: {
    icon: Package,
    color: 'text-violet-600',
    bg: 'bg-violet-100 dark:bg-violet-900/40',
    dot: 'bg-violet-500',
  },
  Pemeliharaan: {
    icon: Wrench,
    color: 'text-orange-600',
    bg: 'bg-orange-100 dark:bg-orange-900/40',
    dot: 'bg-orange-500',
  },
}

function getCategoryConfig(category: string) {
  return CATEGORY_CONFIG[category] ?? CATEGORY_CONFIG['Umum']
}

// ── Relative time helper ───────────────────────────────────────────────────────
function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const diffSec = Math.floor(diffMs / 1000)
  if (diffSec < 60) return 'Baru saja'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} mnt lalu`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} jam lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

// ── Feed Item ──────────────────────────────────────────────────────────────────
function FeedItem({ report, isNew }: { report: FeedReport; isNew: boolean }) {
  const cfg = getCategoryConfig(report.category)
  const Icon = cfg.icon
  const name = report.profiles?.full_name ?? report.profiles?.email ?? 'Karyawan'
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <div
      className={`group flex gap-3 ${isNew ? 'animate-feed-in' : ''}`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0 pt-0.5">
        <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
          {initials}
        </div>
      </div>

      {/* Card */}
      <div className="flex-1 min-w-0">
        <div className="bg-card border border-border/50 rounded-xl p-3.5 group-hover:border-primary/20 transition-colors">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-sm text-foreground truncate">
                {name}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color} flex-shrink-0`}
              >
                <Icon className="w-3 h-3" />
                {report.category}
              </span>
            </div>
            <span className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
              <Clock className="w-3 h-3" />
              {relativeTime(report.created_at)}
            </span>
          </div>

          {/* Content */}
          <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3">
            {report.content}
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Empty State ────────────────────────────────────────────────────────────────
function EmptyFeed() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
        <FileText className="w-7 h-7 text-muted-foreground/40" />
      </div>
      <p className="font-semibold text-foreground text-sm">Belum ada aktivitas hari ini</p>
      <p className="text-muted-foreground text-xs mt-1 max-w-xs leading-relaxed">
        Laporan dari staf akan muncul di sini secara otomatis saat mereka mengirimkan aktivitas.
      </p>
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function LiveFeed({ reports }: Props) {
  const prevIdsRef = useRef<Set<string>>(new Set(reports.map((r) => r.id)))
  const newIds = useRef<Set<string>>(new Set())

  useEffect(() => {
    const currentIds = new Set(reports.map((r) => r.id))
    const fresh = new Set<string>()
    for (const id of currentIds) {
      if (!prevIdsRef.current.has(id)) fresh.add(id)
    }
    newIds.current = fresh
    prevIdsRef.current = currentIds
  }, [reports])

  return (
    <div className="relative">
      {reports.length === 0 ? (
        <EmptyFeed />
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <FeedItem
              key={report.id}
              report={report}
              isNew={newIds.current.has(report.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
