'use client'

import { useEffect, useState, useCallback } from 'react'
import { Toaster } from 'sonner'
import Link from 'next/link'
import { logout } from '@/lib/supabase/actions'
import { createClient } from '@/lib/supabase/client'
import AttendanceCard from './AttendanceCard'
import ReportDrawer from './ReportDrawer'
import ActivityFeed from './ActivityFeed'
import { Plus, Building2 } from 'lucide-react'

interface AttendanceRecord {
  id: string
  check_in_time: string
  check_out_time: string | null
}

interface ReportRecord {
  id: string
  content: string
  category: string
  created_at: string
}

interface Props {
  userId: string
  userEmail: string
  fullName: string
  churchId: string
  churchName: string
  role: string
}

export default function EmployeeDashboard({
  userId,
  userEmail,
  fullName,
  churchId,
  churchName,
  role,
}: Props) {
  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null)
  const [reports, setReports] = useState<ReportRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const supabase = createClient()
  const firstName = fullName.split(' ')[0] || 'Karyawan'

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Selamat pagi'
    if (hour < 17) return 'Selamat siang'
    return 'Selamat malam'
  }

  const fetchTodayData = useCallback(async () => {
    const today = new Date().toISOString().split('T')[0]

    const [{ data: att }, { data: rep }] = await Promise.all([
      supabase
        .from('attendance')
        .select('id, check_in_time, check_out_time')
        .eq('user_id', userId)
        .eq('date', today)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from('daily_reports')
        .select('id, content, category, created_at')
        .eq('user_id', userId)
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`)
        .order('created_at', { ascending: false }),
    ])

    setAttendance(att ?? null)
    setReports(rep ?? [])
    setIsLoading(false)
  }, [userId])

  useEffect(() => {
    fetchTodayData()
  }, [fetchTodayData])

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-center" />

      {/* ── Navbar ── */}
      <nav className="fixed w-full bg-background/80 backdrop-blur-md z-50 border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Link href="/" className="text-lg font-bold text-primary tracking-tight">
                PantauKerja
              </Link>
              <span className="text-border hidden sm:block">/</span>
              <span className="text-muted-foreground text-sm truncate hidden sm:block">
                {churchName}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-foreground leading-none">{fullName || userEmail}</p>
                <p className="text-xs text-primary mt-0.5 capitalize">{role.replace(/_/g, ' ')}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-primary">
                  {(fullName || userEmail || 'K')[0].toUpperCase()}
                </span>
              </div>
              <form action={logout}>
                <button
                  type="submit"
                  className="text-sm text-muted-foreground hover:text-foreground hover:bg-muted px-3 py-1.5 rounded-lg transition-all border border-border/50 font-medium"
                >
                  Keluar
                </button>
              </form>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Main ── */}
      <main className="pt-16 max-w-2xl mx-auto px-4 pb-10">
        {/* Hero */}
        <section className="relative py-8 overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/8 via-background to-background" />
          <div className="flex items-center justify-between">
            <div>
              <span className="inline-block py-1 px-3 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-2">
                Employee Dashboard
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {getGreeting()}, {firstName} 👋
              </h1>
              <p className="text-muted-foreground mt-1 text-sm flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                {churchName}
              </p>
            </div>
          </div>
        </section>

        {/* ── Attendance Card ── */}
        <AttendanceCard
          attendance={attendance}
          isLoading={isLoading}
          onUpdate={fetchTodayData}
        />

        {/* ── New Report Button ── */}
        <div className="mt-5">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="w-full flex items-center justify-center gap-2.5 bg-primary text-primary-foreground font-semibold rounded-xl py-3.5 hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-primary/20"
            style={{ minHeight: 52 }}
          >
            <Plus className="w-5 h-5" />
            Buat Laporan Aktivitas
          </button>
        </div>

        {/* ── Activity Feed ── */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            Laporan Hari Ini
          </h2>
          <ActivityFeed reports={reports} isLoading={isLoading} />
        </section>
      </main>

      {/* ── Report Drawer ── */}
      <ReportDrawer
        open={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSuccess={() => {
          setIsDrawerOpen(false)
          fetchTodayData()
        }}
      />
    </div>
  )
}
