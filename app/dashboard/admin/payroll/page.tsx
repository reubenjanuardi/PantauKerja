import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PayrollDashboard from '@/components/admin/PayrollDashboard'
import { getPayrollPageData } from './actions'

export default async function PayrollPage() {
  const supabase = await createClient()

  // ── Auth guard ───────────────────────────────────────────────────────────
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
  if (profile.role === 'karyawan') redirect('/dashboard/employee')

  const churchId = profile.church_id

  const { data: church } = await supabase
    .from('churches')
    .select('name')
    .eq('id', churchId)
    .single()

  // ── Initial data: current month ──────────────────────────────────────────
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1 // 1-indexed

  const { rows: initialRows } = await getPayrollPageData(churchId, year, month)

  return (
    <PayrollDashboard
      churchId={churchId}
      churchName={church?.name ?? ''}
      fullName={profile.full_name ?? ''}
      role={profile.role ?? 'admin_sekretariat'}
      initialRows={initialRows}
      initialYear={year}
      initialMonth={month}
    />
  )
}
