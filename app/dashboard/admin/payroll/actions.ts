'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export type PayrollStatus = 'draft' | 'pending' | 'paid' | 'late'

export interface AttendanceSummary {
  daysPresent: number
  lateCount: number
}

export interface PayrollRecord {
  id: string
  user_id: string
  amount: number
  status: PayrollStatus
  period_start: string
  period_end: string
  notes: string | null
}

export interface EmployeePayrollRow {
  userId: string
  fullName: string
  email: string
  role: string
  salaryBase: number
  daysPresent: number
  lateCount: number
  deductionAmount: number
  finalAmount: number
  payroll: PayrollRecord | null
}

const LATE_DEDUCTION = 50_000 // Rp 50.000 per late arrival

// ── Helpers ──────────────────────────────────────────────────────────────────

/** ISO date string for first day of month */
function periodStart(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`
}

/** ISO date string for last day of month */
function periodEnd(year: number, month: number): string {
  const lastDay = new Date(year, month, 0).getDate()
  return `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
}

// ── Main data fetch ───────────────────────────────────────────────────────────

export async function getPayrollPageData(
  churchId: string,
  year: number,
  month: number
): Promise<{ rows: EmployeePayrollRow[]; error: string | null }> {
  const supabase = await createClient()

  const start = periodStart(year, month)
  const end = periodEnd(year, month)

  // Fetch profiles, attendance for the period, and existing payroll records in parallel
  const [profilesResult, attendanceResult, payrollResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, email, role, salary_base')
      .eq('church_id', churchId)
      .order('full_name'),

    supabase
      .from('attendance')
      .select('user_id, status')
      .eq('church_id', churchId)
      .gte('date', start)
      .lte('date', end),

    supabase
      .from('payroll')
      .select('id, user_id, amount, status, period_start, period_end, notes')
      .eq('church_id', churchId)
      .eq('period_start', start)
      .eq('period_end', end),
  ])

  if (profilesResult.error) {
    return { rows: [], error: profilesResult.error.message }
  }

  const profiles = profilesResult.data ?? []
  const attendance = attendanceResult.data ?? []
  const payrollRecords = payrollResult.data ?? []

  // Build attendance summary per user
  const attMap = new Map<string, AttendanceSummary>()
  for (const att of attendance) {
    const existing = attMap.get(att.user_id) ?? { daysPresent: 0, lateCount: 0 }
    attMap.set(att.user_id, {
      daysPresent: existing.daysPresent + 1,
      lateCount: existing.lateCount + (att.status === 'late' ? 1 : 0),
    })
  }

  // Build payroll record map per user
  const payMap = new Map<string, PayrollRecord>()
  for (const p of payrollRecords) {
    payMap.set(p.user_id, p as PayrollRecord)
  }

  // Compose rows
  const rows: EmployeePayrollRow[] = profiles.map((profile) => {
    const att = attMap.get(profile.id) ?? { daysPresent: 0, lateCount: 0 }
    const salaryBase = Number(profile.salary_base ?? 3_000_000)
    const deductionAmount = att.lateCount * LATE_DEDUCTION
    const finalAmount = Math.max(0, salaryBase - deductionAmount)

    return {
      userId: profile.id,
      fullName: profile.full_name ?? '',
      email: profile.email,
      role: profile.role ?? 'karyawan',
      salaryBase,
      daysPresent: att.daysPresent,
      lateCount: att.lateCount,
      deductionAmount,
      finalAmount,
      payroll: payMap.get(profile.id) ?? null,
    }
  })

  return { rows, error: null }
}

// ── Upsert a single payroll record ───────────────────────────────────────────

export async function upsertPayrollRecord(params: {
  churchId: string
  userId: string
  year: number
  month: number
  amount: number
  status: PayrollStatus
  notes?: string
}): Promise<{ error: string | null }> {
  const supabase = await createClient()

  const start = periodStart(params.year, params.month)
  const end = periodEnd(params.year, params.month)

  // Check for existing record
  const { data: existing } = await supabase
    .from('payroll')
    .select('id')
    .eq('church_id', params.churchId)
    .eq('user_id', params.userId)
    .eq('period_start', start)
    .eq('period_end', end)
    .single()

  let error
  if (existing?.id) {
    // Update
    const result = await supabase
      .from('payroll')
      .update({
        amount: params.amount,
        status: params.status,
        notes: params.notes ?? null,
      })
      .eq('id', existing.id)
    error = result.error
  } else {
    // Insert
    const result = await supabase.from('payroll').insert({
      church_id: params.churchId,
      user_id: params.userId,
      amount: params.amount,
      status: params.status,
      period_start: start,
      period_end: end,
      notes: params.notes ?? null,
    })
    error = result.error
  }

  if (error) return { error: error.message }

  revalidatePath('/dashboard/admin/payroll')
  return { error: null }
}

// ── Bulk finalize: create 'pending' records for all without one ───────────────

export async function bulkFinalizePayroll(params: {
  churchId: string
  year: number
  month: number
  rows: Array<{ userId: string; finalAmount: number }>
}): Promise<{ processed: number; error: string | null }> {
  const supabase = await createClient()

  const start = periodStart(params.year, params.month)
  const end = periodEnd(params.year, params.month)

  // Get existing payroll records for this period
  const { data: existing } = await supabase
    .from('payroll')
    .select('user_id')
    .eq('church_id', params.churchId)
    .eq('period_start', start)
    .eq('period_end', end)

  const existingIds = new Set((existing ?? []).map((r) => r.user_id))

  const toInsert = params.rows
    .filter((r) => !existingIds.has(r.userId))
    .map((r) => ({
      church_id: params.churchId,
      user_id: r.userId,
      amount: r.finalAmount,
      status: 'pending' as PayrollStatus,
      period_start: start,
      period_end: end,
    }))

  if (toInsert.length === 0) {
    return { processed: 0, error: null }
  }

  const { error } = await supabase.from('payroll').insert(toInsert)
  if (error) return { processed: 0, error: error.message }

  revalidatePath('/dashboard/admin/payroll')
  return { processed: toInsert.length, error: null }
}

// ── Update payroll status ────────────────────────────────────────────────────

export async function updatePayrollStatus(
  payrollId: string,
  status: PayrollStatus
): Promise<{ error: string | null }> {
  const supabase = await createClient()

  const { error } = await supabase
    .from('payroll')
    .update({ status })
    .eq('id', payrollId)

  if (error) return { error: error.message }

  revalidatePath('/dashboard/admin/payroll')
  return { error: null }
}
