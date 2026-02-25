'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// ────────────────────────────────────────────────────────────────────────────
// Clock In
// ────────────────────────────────────────────────────────────────────────────
export async function clockIn(lat: number, lng: number) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Tidak terautentikasi.' }

  // Get the user's church_id
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('church_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile?.church_id) {
    return { error: 'Profil tidak ditemukan atau belum bergabung ke gereja.' }
  }

  const today = new Date().toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('attendance')
    .insert({
      user_id: user.id,
      church_id: profile.church_id,
      check_in_time: new Date().toISOString(),
      // Store as WKT string — Supabase/PostGIS accepts this for geography columns
      check_in_location: `POINT(${lng} ${lat})`,
      date: today,
      status: 'present',
    })
    .select()
    .single()

  if (error) return { error: error.message }

  revalidatePath('/dashboard/employee')
  return { data }
}

// ────────────────────────────────────────────────────────────────────────────
// Clock Out
// ────────────────────────────────────────────────────────────────────────────
export async function clockOut(attendanceId: string, lat: number, lng: number) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Tidak terautentikasi.' }

  const { data, error } = await supabase
    .from('attendance')
    .update({
      check_out_time: new Date().toISOString(),
      check_out_location: `POINT(${lng} ${lat})`,
    })
    .eq('id', attendanceId)
    .eq('user_id', user.id) // extra safety check
    .select()
    .single()

  if (error) return { error: error.message }

  revalidatePath('/dashboard/employee')
  return { data }
}

// ────────────────────────────────────────────────────────────────────────────
// Submit Daily Report
// ────────────────────────────────────────────────────────────────────────────
export async function submitReport(content: string, category: string) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: 'Tidak terautentikasi.' }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('church_id')
    .eq('id', user.id)
    .single()

  if (profileError || !profile?.church_id) {
    return { error: 'Profil tidak ditemukan atau belum bergabung ke gereja.' }
  }

  if (!content.trim()) return { error: 'Deskripsi laporan tidak boleh kosong.' }

  const { data, error } = await supabase
    .from('daily_reports')
    .insert({
      user_id: user.id,
      church_id: profile.church_id,
      content: content.trim(),
      category,
    })
    .select()
    .single()

  if (error) return { error: error.message }

  revalidatePath('/dashboard/employee')
  return { data }
}
