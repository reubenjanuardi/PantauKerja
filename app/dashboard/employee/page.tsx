import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import EmployeeDashboard from '@/components/employee/EmployeeDashboard'

export default async function EmployeeDashboardPage() {
  const supabase = await createClient()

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

  const { data: church } = await supabase
    .from('churches')
    .select('name')
    .eq('id', profile.church_id)
    .single()

  return (
    <EmployeeDashboard
      userId={user.id}
      userEmail={user.email ?? ''}
      fullName={profile.full_name ?? ''}
      churchId={profile.church_id}
      churchName={church?.name ?? ''}
      role={profile.role ?? 'karyawan'}
    />
  )
}
