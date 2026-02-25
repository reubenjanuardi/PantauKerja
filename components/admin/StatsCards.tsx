'use client'

import { Users, Clock, FileText, AlertTriangle } from 'lucide-react'

interface Stats {
  totalStaff: number
  onDuty: number
  reportsToday: number
  lateArrivals: number
}

interface Props {
  stats: Stats
}

const cards = [
  {
    key: 'totalStaff' as keyof Stats,
    label: 'Total Staf',
    icon: Users,
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
  },
  {
    key: 'onDuty' as keyof Stats,
    label: 'Sedang Bertugas',
    icon: Clock,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 dark:bg-emerald-900/20',
    border: 'border-emerald-200 dark:border-emerald-800',
  },
  {
    key: 'reportsToday' as keyof Stats,
    label: 'Laporan Hari Ini',
    icon: FileText,
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-900/20',
    border: 'border-blue-200 dark:border-blue-800',
  },
  {
    key: 'lateArrivals' as keyof Stats,
    label: 'Keterlambatan',
    icon: AlertTriangle,
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-900/20',
    border: 'border-amber-200 dark:border-amber-800',
  },
]

export default function StatsCards({ stats }: Props) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon
        const value = stats[card.key]
        return (
          <div
            key={card.key}
            className={`bg-card rounded-xl border ${card.border} p-4 sm:p-5 hover:shadow-sm transition-all duration-200`}
          >
            <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${card.color}`} />
            </div>
            <p className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
              {value}
            </p>
            <p className="text-muted-foreground text-xs sm:text-sm mt-0.5 leading-tight">
              {card.label}
            </p>
          </div>
        )
      })}
    </div>
  )
}
