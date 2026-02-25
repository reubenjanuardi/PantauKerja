import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminDashboard from '@/components/admin/AdminDashboard'
import type { FeedReport } from '@/components/admin/LiveFeed'
import type { AttendanceRow } from '@/components/admin/AttendanceTable'

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  // ── Auth guard ────────────────────────────────────────────────────────────
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, church_id')
    .eq('id', user.id)
    .single()

  if (!profile?.church_id) redirect('/onboarding')

  // ── Role guard ────────────────────────────────────────────────────────────
  if (profile.role === 'karyawan') redirect('/dashboard/employee')

  const churchId = profile.church_id

  const { data: church } = await supabase
    .from('churches')
    .select('name')
    .eq('id', churchId)
    .single()

  // ── Date boundaries (local date as UTC ISO) ───────────────────────────────
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date()
  todayEnd.setHours(23, 59, 59, 999)

  const todayStr = todayStart.toISOString().split('T')[0] // e.g. "2026-02-24"

  // ── Parallel data fetch ───────────────────────────────────────────────────
  const [
    { count: totalStaff },
    { data: todayAttendance },
    { count: reportsToday },
    { count: lateArrivals },
    { data: allProfiles },
    { data: todayReports },
  ] = await Promise.all([
    // Total staff count
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('church_id', churchId),

    // Today's attendance records (for on-duty calc)
    supabase
      .from('attendance')
      .select('id, user_id, check_in_time, check_out_time, check_in_location, status')
      .eq('church_id', churchId)
      .eq('date', todayStr),

    // Reports count today
    supabase
      .from('daily_reports')
      .select('*', { count: 'exact', head: true })
      .eq('church_id', churchId)
      .gte('created_at', todayStart.toISOString())
      .lte('created_at', todayEnd.toISOString()),

    // Late arrivals today
    supabase
      .from('attendance')
      .select('*', { count: 'exact', head: true })
      .eq('church_id', churchId)
      .eq('status', 'late')
      .eq('date', todayStr),

    // All profiles for the church
    supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('church_id', churchId)
      .order('full_name'),

    // Today's daily reports (newest first) with profile join
    supabase
      .from('daily_reports')
      .select('id, content, category, created_at, user_id, profiles(full_name, email)')
      .eq('church_id', churchId)
      .gte('created_at', todayStart.toISOString())
      .lte('created_at', todayEnd.toISOString())
      .order('created_at', { ascending: false })
      .limit(50),
  ])

  // ── On-duty count (has check_in today, no check_out yet) ─────────────────
  const onDutySet = new Set(
    (todayAttendance ?? [])
      .filter((a) => a.check_in_time && !a.check_out_time)
      .map((a) => a.user_id)
  )

  const stats = {
    totalStaff: totalStaff ?? 0,
    onDuty: onDutySet.size,
    reportsToday: reportsToday ?? 0,
    lateArrivals: lateArrivals ?? 0,
  }

  // ── Build attendance table rows ───────────────────────────────────────────
  // Map user_id → today's attendance record (latest one)
  const attByUser = new Map<
    string,
    {
      attendanceId: string
      checkInTime: string | null
      checkOutTime: string | null
      checkInLocation: string | null
    }
  >()
  for (const att of todayAttendance ?? []) {
    // Keep the most recent check-in per user
    if (!attByUser.has(att.user_id) || att.check_in_time) {
      attByUser.set(att.user_id, {
        attendanceId: att.id,
        checkInTime: att.check_in_time,
        checkOutTime: att.check_out_time,
        checkInLocation: att.check_in_location,
      })
    }
  }

  const attendanceRows: AttendanceRow[] = (allProfiles ?? []).map((p) => {
    const att = attByUser.get(p.id)
    const isOnDuty = att ? Boolean(att.checkInTime && !att.checkOutTime) : false
    return {
      userId: p.id,
      fullName: p.full_name ?? '',
      email: p.email,
      role: p.role ?? 'karyawan',
      attendanceId: att?.attendanceId ?? null,
      checkInTime: att?.checkInTime ?? null,
      checkOutTime: att?.checkOutTime ?? null,
      checkInLocation: att?.checkInLocation ?? null,
      status: isOnDuty ? 'on_duty' : 'off_duty',
    }
  })

  // Sort: on-duty first
  attendanceRows.sort((a, b) => {
    if (a.status === b.status) return 0
    return a.status === 'on_duty' ? -1 : 1
  })

  // ── Normalize reports for client ──────────────────────────────────────────
  const initialReports: FeedReport[] = (todayReports ?? []).map((r) => ({
    id: r.id,
    content: r.content,
    category: r.category,
    created_at: r.created_at,
    profiles: Array.isArray(r.profiles)
      ? (r.profiles[0] ?? null)
      : (r.profiles ?? null),
  }))

  return (
    <AdminDashboard
      userId={user.id}
      userEmail={user.email ?? ''}
      fullName={profile.full_name ?? ''}
      churchId={churchId}
      churchName={church?.name ?? ''}
      role={profile.role ?? 'admin_sekretariat'}
      initialStats={stats}
      initialReports={initialReports}
      initialAttendance={attendanceRows}
    />
  )
}
