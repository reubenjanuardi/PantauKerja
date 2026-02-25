'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import { logout } from '@/lib/supabase/actions'
import { createClient } from '@/lib/supabase/client'
import { Toaster } from 'sonner'
import {
  Building2,
  Radio,
  LayoutDashboard,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import StatsCards from './StatsCards'
import LiveFeed, { type FeedReport } from './LiveFeed'
import AttendanceTable, { type AttendanceRow } from './AttendanceTable'

interface Stats {
  totalStaff: number
  onDuty: number
  reportsToday: number
  lateArrivals: number
}

interface Props {
  userId: string
  userEmail: string
  fullName: string
  churchId: string
  churchName: string
  role: string
  initialStats: Stats
  initialReports: FeedReport[]
  initialAttendance: AttendanceRow[]
}

type Section = 'feed' | 'attendance'

// ── Sidebar nav items ──────────────────────────────────────────────────────────
const NAV_ITEMS: { key: Section; label: string; icon: React.ElementType }[] = [
  { key: 'feed', label: 'Live Feed', icon: Radio },
  { key: 'attendance', label: 'Kehadiran', icon: Users },
]

export default function AdminDashboard({
  userId,
  userEmail,
  fullName,
  churchId,
  role,
  churchName,
  initialStats,
  initialReports,
  initialAttendance,
}: Props) {
  const [activeSection, setActiveSection] = useState<Section>('feed')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [stats, setStats] = useState<Stats>(initialStats)
  const [reports, setReports] = useState<FeedReport[]>(initialReports)
  const [attendance] = useState<AttendanceRow[]>(initialAttendance)

  const supabase = createClient()
  const firstName = fullName.split(' ')[0] || 'Admin'

  // ── Live greeting ────────────────────────────────────────────────────────────
  const getGreeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Selamat pagi'
    if (h < 17) return 'Selamat siang'
    return 'Selamat malam'
  }

  // ── Supabase Realtime ────────────────────────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel('admin-live-feed')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'daily_reports',
          filter: `church_id=eq.${churchId}`,
        },
        async (payload) => {
          const newRow = payload.new as {
            id: string
            content: string
            category: string
            created_at: string
            user_id: string
            church_id: string
          }

          // Fetch the reporter's profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('full_name, email')
            .eq('id', newRow.user_id)
            .single()

          const newReport: FeedReport = {
            id: newRow.id,
            content: newRow.content,
            category: newRow.category,
            created_at: newRow.created_at,
            profiles: profile
              ? { full_name: profile.full_name, email: profile.email }
              : null,
          }

          setReports((prev) => [newReport, ...prev])
          setStats((prev) => ({
            ...prev,
            reportsToday: prev.reportsToday + 1,
          }))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [churchId])

  const initials = fullName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  return (
    <div className="min-h-screen bg-background flex">
      <Toaster richColors position="top-right" />

      {/* ── Mobile Overlay ── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={`
          fixed top-0 left-0 h-full w-64 bg-card border-r border-border/50 z-40
          flex flex-col transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:relative lg:flex
        `}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-border/50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Link href="/" className="text-lg font-bold text-primary tracking-tight">
              PantauKerja
            </Link>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Church info */}
        <div className="px-4 py-3 border-b border-border/50">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">{churchName}</p>
              <p className="text-xs text-muted-foreground capitalize">
                {role.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
            Monitoring
          </p>
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => {
                setActiveSection(key)
                setSidebarOpen(false)
              }}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                ${
                  activeSection === key
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }
              `}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        {/* User + logout */}
        <div className="border-t border-border/50 p-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate leading-none">
                {fullName || userEmail}
              </p>
              <p className="text-xs text-muted-foreground truncate mt-0.5">{userEmail}</p>
            </div>
            <form action={logout}>
              <button
                type="submit"
                title="Sign out"
                className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded-md hover:bg-destructive/10"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top-bar (mobile only) */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-background/80 backdrop-blur-md border-b border-border/50">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-muted-foreground hover:text-foreground"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="text-base font-bold text-primary">
            PantauKerja
          </Link>
          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
            {initials}
          </div>
        </header>

        {/* Scrollable area */}
        <main className="flex-1 overflow-y-auto">
          {/* Page header */}
          <div className="border-b border-border/50 bg-background/60 backdrop-blur-sm px-6 py-5">
            <div className="flex items-start justify-between gap-4 max-w-6xl mx-auto">
              <div>
                <span className="inline-block py-0.5 px-2.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-2">
                  Admin Dashboard
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                  {getGreeting()}, {firstName} 👋
                </h1>
                <p className="text-muted-foreground text-sm mt-0.5">
                  Pantau operasional{' '}
                  <span className="text-primary font-medium">{churchName}</span> secara real-time.
                </p>
              </div>

              {/* Live indicator */}
              <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-full px-3 py-1.5 flex-shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Live
                </span>
              </div>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* Stats Row */}
            <StatsCards stats={stats} />

            {/* Section content */}
            {activeSection === 'feed' && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Radio className="w-4 h-4 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">
                    Live Activity Feed
                  </h2>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {reports.length} laporan hari ini
                  </span>
                </div>
                <LiveFeed reports={reports} />
              </section>
            )}

            {activeSection === 'attendance' && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Users className="w-4 h-4 text-primary" />
                  <h2 className="text-base font-semibold text-foreground">
                    Status Kehadiran Staf
                  </h2>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {attendance.filter((r) => r.status === 'on_duty').length} /{' '}
                    {attendance.length} hadir
                  </span>
                </div>
                <AttendanceTable rows={attendance} />
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
