'use client'

import { useState, useTransition, useCallback } from 'react'
import Link from 'next/link'
import { logout } from '@/lib/supabase/actions'
import { Toaster, toast } from 'sonner'
import {
  Building2,
  LayoutDashboard,
  Users,
  Wallet,
  LogOut,
  Menu,
  X,
  ChevronDown,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  RefreshCw,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import SalarySlipModal from './SalarySlipModal'
import {
  getPayrollPageData,
  upsertPayrollRecord,
  bulkFinalizePayroll,
  updatePayrollStatus,
  type EmployeePayrollRow,
  type PayrollStatus,
} from '@/app/dashboard/admin/payroll/actions'

// ── Constants ────────────────────────────────────────────────────────────────

const MONTHS = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
]

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 3 }, (_, i) => CURRENT_YEAR - i)

const STATUS_LABELS: Record<PayrollStatus, string> = {
  draft: 'Draft',
  pending: 'Pending',
  paid: 'Lunas',
  late: 'Terlambat',
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

function StatusBadge({ status }: { status: PayrollStatus }) {
  const map: Record<PayrollStatus, string> = {
    draft: 'bg-muted text-muted-foreground border-border',
    pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
    late: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',
  }
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status]}`}>
      {status === 'paid' && <CheckCircle2 className="w-3 h-3" />}
      {status === 'pending' && <Clock className="w-3 h-3" />}
      {status === 'late' && <AlertTriangle className="w-3 h-3" />}
      {STATUS_LABELS[status]}
    </span>
  )
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  churchId: string
  churchName: string
  fullName: string
  role: string
  initialRows: EmployeePayrollRow[]
  initialYear: number
  initialMonth: number
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PayrollDashboard({
  churchId,
  churchName,
  fullName,
  role,
  initialRows,
  initialYear,
  initialMonth,
}: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [year, setYear] = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)
  const [rows, setRows] = useState<EmployeePayrollRow[]>(initialRows)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeePayrollRow | null>(null)
  const [slipOpen, setSlipOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const initials = fullName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()

  // ── Refetch data when month/year changes ─────────────────────────────────
  const refetch = useCallback(
    (y: number, m: number) => {
      startTransition(async () => {
        const { rows: newRows, error } = await getPayrollPageData(churchId, y, m)
        if (error) {
          toast.error('Gagal memuat data: ' + error)
        } else {
          setRows(newRows)
        }
      })
    },
    [churchId]
  )

  const handleYearChange = (v: string) => {
    const y = Number(v)
    setYear(y)
    refetch(y, month)
  }

  const handleMonthChange = (v: string) => {
    const m = Number(v)
    setMonth(m)
    refetch(year, m)
  }

  // ── Finalize single employee ──────────────────────────────────────────────
  const handleFinalize = (row: EmployeePayrollRow) => {
    startTransition(async () => {
      const { error } = await upsertPayrollRecord({
        churchId,
        userId: row.userId,
        year,
        month,
        amount: row.finalAmount,
        status: 'pending',
      })
      if (error) {
        toast.error('Gagal menyimpan: ' + error)
      } else {
        toast.success(`Payroll ${row.fullName} berhasil dibuat`)
        refetch(year, month)
      }
    })
  }

  // ── Mark as paid ──────────────────────────────────────────────────────────
  const handleMarkPaid = (row: EmployeePayrollRow) => {
    if (!row.payroll) return
    startTransition(async () => {
      const { error } = await updatePayrollStatus(row.payroll!.id, 'paid')
      if (error) {
        toast.error('Gagal update: ' + error)
      } else {
        toast.success(`${row.fullName} ditandai Lunas ✓`)
        refetch(year, month)
      }
    })
  }

  // ── Change status via dropdown ────────────────────────────────────────────
  const handleStatusChange = (row: EmployeePayrollRow, status: PayrollStatus) => {
    if (!row.payroll) return
    startTransition(async () => {
      const { error } = await updatePayrollStatus(row.payroll!.id, status)
      if (error) {
        toast.error('Gagal update: ' + error)
      } else {
        toast.success('Status diperbarui')
        refetch(year, month)
      }
    })
  }

  // ── Bulk finalize ─────────────────────────────────────────────────────────
  const handleBulkFinalize = () => {
    startTransition(async () => {
      const { processed, error } = await bulkFinalizePayroll({
        churchId,
        year,
        month,
        rows: rows.map((r) => ({ userId: r.userId, finalAmount: r.finalAmount })),
      })
      if (error) {
        toast.error('Gagal: ' + error)
      } else if (processed === 0) {
        toast.info('Semua karyawan sudah memiliki record payroll.')
      } else {
        toast.success(`${processed} payroll berhasil dibuat sebagai Pending`)
        refetch(year, month)
      }
    })
  }

  // ── Summary stats ─────────────────────────────────────────────────────────
  const totalPayout = rows.reduce((sum, r) => sum + (r.payroll ? r.finalAmount : 0), 0)
  const staffPaid = rows.filter((r) => r.payroll?.status === 'paid').length
  const staffPending = rows.filter((r) => r.payroll && r.payroll.status !== 'paid').length
  const staffNone = rows.filter((r) => !r.payroll).length
  const monthLabel = MONTHS.find((m) => m.value === String(month))?.label ?? ''

  return (
    <div className="min-h-screen bg-background flex">
      <Toaster richColors position="top-right" />

      {/* Mobile overlay */}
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
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-border/50 flex-shrink-0">
          <Link href="/" className="text-lg font-bold text-primary tracking-tight">
            PantauKerja
          </Link>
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
              <p className="text-xs text-muted-foreground capitalize">{role.replace(/_/g, ' ')}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-2">
            Menu
          </p>
          <Link
            href="/dashboard/admin"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
          >
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            Dashboard
          </Link>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground shadow-sm">
            <Wallet className="w-4 h-4 flex-shrink-0" />
            Penggajian
          </div>
        </nav>

        {/* User + logout */}
        <div className="border-t border-border/50 p-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground truncate leading-none">{fullName}</p>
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

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between h-14 px-4 bg-background/80 backdrop-blur-md border-b border-border/50">
          <button onClick={() => setSidebarOpen(true)} className="text-muted-foreground hover:text-foreground">
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="text-base font-bold text-primary">PantauKerja</Link>
          <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
            {initials}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {/* Page header */}
          <div className="border-b border-border/50 bg-background/60 backdrop-blur-sm px-6 py-5">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="inline-block py-0.5 px-2.5 rounded-full bg-primary/10 text-primary text-xs font-semibold mb-2">
                    Penggajian
                  </span>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                    Manajemen Payroll
                  </h1>
                  <p className="text-muted-foreground text-sm mt-0.5">
                    Hitung & kelola gaji staf{' '}
                    <span className="text-primary font-medium">{churchName}</span>
                  </p>
                </div>

                {/* Month/Year picker */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Select value={String(month)} onValueChange={handleMonthChange}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={String(year)} onValueChange={handleYearChange}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {YEARS.map((y) => (
                        <SelectItem key={y} value={String(y)}>
                          {y}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isPending && (
                    <RefreshCw className="w-4 h-4 animate-spin text-muted-foreground" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">

            {/* ── Summary Cards ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-border bg-card p-5 space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total Payout</p>
                <p className="text-2xl font-extrabold text-foreground">{formatIDR(totalPayout)}</p>
                <p className="text-xs text-muted-foreground">{monthLabel} {year}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-900/10 dark:border-emerald-800 p-5 space-y-1">
                <p className="text-xs text-emerald-700 dark:text-emerald-400 uppercase tracking-wider font-medium">Sudah Lunas</p>
                <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                  {staffPaid} <span className="text-base font-normal">staf</span>
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-500">dari {rows.length} total</p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800 p-5 space-y-1">
                <p className="text-xs text-amber-700 dark:text-amber-400 uppercase tracking-wider font-medium">Belum Dibayar</p>
                <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-400">
                  {staffPending + staffNone} <span className="text-base font-normal">staf</span>
                </p>
                <p className="text-xs text-amber-600 dark:text-amber-500">
                  {staffPending} pending · {staffNone} belum diproses
                </p>
              </div>
            </div>

            {/* ── Payroll Table ── */}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <h2 className="font-semibold text-sm">Daftar Gaji — {monthLabel} {year}</h2>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleBulkFinalize}
                  disabled={isPending}
                  className="gap-1.5 text-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Finalisasi Semua
                </Button>
              </div>

              {rows.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Wallet className="w-10 h-10 text-muted-foreground/40 mb-3" />
                  <p className="text-muted-foreground font-medium">Tidak ada data staf</p>
                  <p className="text-xs text-muted-foreground mt-1">Belum ada karyawan terdaftar di gereja ini.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-xs">Karyawan</TableHead>
                      <TableHead className="text-xs text-center">Hari Hadir</TableHead>
                      <TableHead className="text-xs text-center">Terlambat</TableHead>
                      <TableHead className="text-xs text-right">Gaji Pokok</TableHead>
                      <TableHead className="text-xs text-right">Potongan</TableHead>
                      <TableHead className="text-xs text-right font-bold">Total Bersih</TableHead>
                      <TableHead className="text-xs text-center">Status</TableHead>
                      <TableHead className="text-xs text-center">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => {
                      const isLate = row.lateCount > 0
                      return (
                        <TableRow
                          key={row.userId}
                          className={`${isLate ? 'bg-amber-50/40 dark:bg-amber-900/5 hover:bg-amber-50/60 dark:hover:bg-amber-900/10' : ''}`}
                        >
                          {/* Employee */}
                          <TableCell>
                            <button
                              onClick={() => {
                                setSelectedEmployee(row)
                                setSlipOpen(true)
                              }}
                              className="text-left group"
                            >
                              <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                                {row.fullName || '—'}
                              </p>
                              <p className="text-xs text-muted-foreground capitalize">
                                {row.role.replace(/_/g, ' ')}
                              </p>
                            </button>
                          </TableCell>

                          {/* Days present */}
                          <TableCell className="text-center">
                            {row.daysPresent === 0 ? (
                              <span className="text-xs text-muted-foreground italic">—</span>
                            ) : (
                              <span className="font-medium text-sm">{row.daysPresent}</span>
                            )}
                          </TableCell>

                          {/* Late count */}
                          <TableCell className="text-center">
                            {row.lateCount > 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-600 font-semibold text-sm">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {row.lateCount}×
                              </span>
                            ) : (
                              <span className="text-emerald-600 text-sm font-medium">—</span>
                            )}
                          </TableCell>

                          {/* Base salary */}
                          <TableCell className="text-right text-sm">
                            {formatIDR(row.salaryBase)}
                          </TableCell>

                          {/* Deduction */}
                          <TableCell className="text-right">
                            {row.deductionAmount > 0 ? (
                              <span className="text-red-600 text-sm font-medium">
                                −{formatIDR(row.deductionAmount)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-sm">—</span>
                            )}
                          </TableCell>

                          {/* Final amount */}
                          <TableCell className="text-right">
                            <span className="font-bold text-sm text-foreground">
                              {formatIDR(row.finalAmount)}
                            </span>
                          </TableCell>

                          {/* Status */}
                          <TableCell className="text-center">
                            {row.payroll ? (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="flex items-center gap-1 mx-auto" disabled={isPending}>
                                    <StatusBadge status={row.payroll.status as PayrollStatus} />
                                    <ChevronDown className="w-3 h-3 text-muted-foreground" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="center">
                                  {(['draft', 'pending', 'paid', 'late'] as PayrollStatus[]).map((s) => (
                                    <DropdownMenuItem
                                      key={s}
                                      onClick={() => handleStatusChange(row, s)}
                                      className="text-sm"
                                    >
                                      <StatusBadge status={s} />
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">Belum ada</span>
                            )}
                          </TableCell>

                          {/* Action */}
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Show slip */}
                              <button
                                onClick={() => {
                                  setSelectedEmployee(row)
                                  setSlipOpen(true)
                                }}
                                title="Lihat Slip"
                                className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                              >
                                <FileText className="w-4 h-4" />
                              </button>

                              {!row.payroll ? (
                                <Button
                                  size="sm"
                                  onClick={() => handleFinalize(row)}
                                  disabled={isPending}
                                  className="h-7 text-xs px-2.5"
                                >
                                  Proses
                                </Button>
                              ) : row.payroll.status !== 'paid' ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleMarkPaid(row)}
                                  disabled={isPending}
                                  className="h-7 text-xs px-2.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                >
                                  Bayar
                                </Button>
                              ) : (
                                <span className="text-xs text-emerald-600 font-medium px-2">✓ Lunas</span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}

              {/* No attendance empty state */}
              {rows.length > 0 && rows.every((r) => r.daysPresent === 0) && (
                <div className="border-t border-border px-5 py-3 bg-muted/20">
                  <p className="text-xs text-muted-foreground text-center">
                    💡 Tidak ada data kehadiran untuk periode ini. Payroll tetap bisa diproses berdasarkan gaji pokok.
                  </p>
                </div>
              )}
            </div>

            {/* Deduction info */}
            <div className="rounded-lg border border-border/60 bg-muted/20 px-4 py-3 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-muted-foreground">
                Formula: <span className="font-medium text-foreground">Gaji Bersih = Gaji Pokok − (Jumlah Terlambat × Rp 50.000)</span>.
                Potongan keterlambatan dihitung per kejadian. Gaji tidak bisa bernilai negatif.
              </p>
            </div>
          </div>
        </main>
      </div>

      {/* Salary Slip Modal */}
      <SalarySlipModal
        open={slipOpen}
        onClose={() => setSlipOpen(false)}
        row={selectedEmployee}
        churchName={churchName}
        year={year}
        month={month}
      />
    </div>
  )
}
