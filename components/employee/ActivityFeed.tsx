'use client'

import { FileText, Clock } from 'lucide-react'

interface ReportRecord {
  id: string
  content: string
  category: string
  created_at: string
}

interface Props {
  reports: ReportRecord[]
  isLoading: boolean
}

const CATEGORY_STYLES: Record<string, { color: string; bg: string }> = {
  Umum:       { color: 'text-slate-600',   bg: 'bg-slate-100 dark:bg-slate-800/60' },
  Kebersihan: { color: 'text-sky-600',     bg: 'bg-sky-100 dark:bg-sky-900/40' },
  Keamanan:   { color: 'text-amber-700',   bg: 'bg-amber-100 dark:bg-amber-900/40' },
  Logistik:   { color: 'text-violet-600',  bg: 'bg-violet-100 dark:bg-violet-900/40' },
}

function getStyle(category: string) {
  return CATEGORY_STYLES[category] ?? CATEGORY_STYLES['Umum']
}

export default function ActivityFeed({ reports, isLoading }: Props) {
  // ── Skeleton ─────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 rounded-full bg-muted" />
              {i < 3 && <div className="w-px flex-1 bg-border/50 mt-1" />}
            </div>
            <div className="flex-1 pb-4">
              <div className="h-3 w-16 bg-muted rounded mb-2" />
              <div className="h-4 w-full bg-muted rounded mb-1" />
              <div className="h-4 w-3/4 bg-muted rounded" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  // ── Empty state ───────────────────────────────────────────────────────────
  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
          <FileText className="w-6 h-6 text-muted-foreground/50" />
        </div>
        <p className="font-medium text-foreground text-sm">Belum ada laporan hari ini</p>
        <p className="text-muted-foreground text-xs mt-1">
          Klik tombol di atas untuk mencatat aktivitas pertamamu.
        </p>
      </div>
    )
  }

  // ── Timeline ──────────────────────────────────────────────────────────────
  return (
    <div className="space-y-0">
      {reports.map((report, idx) => {
        const isLast = idx === reports.length - 1
        const style = getStyle(report.category)
        const time = new Date(report.created_at).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
        const snippet =
          report.content.length > 90
            ? report.content.slice(0, 90) + '…'
            : report.content

        return (
          <div key={report.id} className="flex gap-3">
            {/* Timeline dot + line */}
            <div className="flex flex-col items-center flex-shrink-0 pt-1">
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                <FileText className="w-3.5 h-3.5 text-primary" />
              </div>
              {!isLast && <div className="w-px flex-1 bg-border/50 mt-1 min-h-[20px]" />}
            </div>

            {/* Content */}
            <div className={`flex-1 ${!isLast ? 'pb-4' : 'pb-1'}`}>
              <div className="bg-card border border-border/50 rounded-xl p-3.5 hover:border-primary/20 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full ${style.bg} ${style.color}`}
                  >
                    {report.category}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {time}
                  </span>
                </div>
                <p className="text-sm text-foreground leading-relaxed">{snippet}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
