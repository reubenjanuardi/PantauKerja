'use client'

import { useRef } from 'react'
import { Printer, Building2, User, Calendar, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import type { EmployeePayrollRow } from '@/app/dashboard/admin/payroll/actions'

interface Props {
  open: boolean
  onClose: () => void
  row: EmployeePayrollRow | null
  churchName: string
  year: number
  month: number
}

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

export default function SalarySlipModal({
  open,
  onClose,
  row,
  churchName,
  year,
  month,
}: Props) {
  const slipRef = useRef<HTMLDivElement>(null)

  if (!row) return null

  const handlePrint = () => {
    window.print()
  }

  const periodLabel = `${MONTHS[month - 1]} ${year}`

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl p-0 gap-0 overflow-hidden">
        {/* Action bar (hidden when printing) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 print:hidden">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Slip Gaji — {row.fullName}
            </DialogTitle>
          </DialogHeader>
          <Button
            onClick={handlePrint}
            size="sm"
            className="gap-2 print:hidden"
          >
            <Printer className="w-4 h-4" />
            Cetak / Print
          </Button>
        </div>

        {/* Slip content (this part prints) */}
        <div ref={slipRef} className="p-8 space-y-6 bg-white dark:bg-background text-foreground">
          {/* Header */}
          <div className="text-center border-b border-border pb-5 space-y-1">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Building2 className="w-5 h-5 text-primary" />
              <span className="font-bold text-primary text-lg">{churchName}</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight uppercase">
              Slip Gaji
            </h2>
            <p className="text-muted-foreground text-sm">Periode: {periodLabel}</p>
          </div>

          {/* Employee Info */}
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="flex gap-3">
              <User className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Nama Karyawan</p>
                <p className="font-semibold text-sm">{row.fullName}</p>
                <p className="text-xs text-muted-foreground">{row.email}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Calendar className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Jabatan</p>
                <p className="font-semibold text-sm capitalize">{row.role.replace(/_/g, ' ')}</p>
                <p className="text-xs text-muted-foreground">Periode: {periodLabel}</p>
              </div>
            </div>
          </div>

          {/* Attendance */}
          <div className="rounded-lg border border-border overflow-hidden">
            <div className="bg-muted/40 px-4 py-2 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rekap Kehadiran
              </p>
            </div>
            <div className="divide-y divide-border">
              <div className="flex justify-between items-center px-4 py-3">
                <span className="text-sm text-muted-foreground">Hari Hadir</span>
                <span className="font-semibold text-sm">{row.daysPresent} hari</span>
              </div>
              <div className="flex justify-between items-center px-4 py-3">
                <span className="text-sm text-muted-foreground">Keterlambatan</span>
                <span className={`font-semibold text-sm ${row.lateCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {row.lateCount}× terlambat
                </span>
              </div>
            </div>
          </div>

          {/* Salary Breakdown */}
          <div className="rounded-lg border border-border overflow-hidden">
            <div className="bg-muted/40 px-4 py-2 border-b border-border">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Rincian Gaji
              </p>
            </div>
            <div className="divide-y divide-border">
              <div className="flex justify-between items-center px-4 py-3">
                <span className="text-sm text-muted-foreground">Gaji Pokok</span>
                <span className="font-semibold text-sm text-emerald-600">
                  {formatIDR(row.salaryBase)}
                </span>
              </div>
              {row.lateCount > 0 && (
                <div className="flex justify-between items-center px-4 py-3">
                  <span className="text-sm text-muted-foreground">
                    Potongan Keterlambatan ({row.lateCount}× × {formatIDR(50_000)})
                  </span>
                  <span className="font-semibold text-sm text-red-600">
                    −{formatIDR(row.deductionAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Total */}
          <div className="flex justify-between items-center p-4 rounded-xl bg-primary/5 border border-primary/20">
            <span className="font-bold text-base">Total Gaji Bersih</span>
            <span className="font-extrabold text-xl text-primary">
              {formatIDR(row.finalAmount)}
            </span>
          </div>

          {/* Status */}
          {row.payroll && (
            <div className="flex justify-between items-center text-xs text-muted-foreground pt-2 border-t border-border">
              <span>Status Pembayaran</span>
              <span className="font-semibold capitalize">{row.payroll.status}</span>
            </div>
          )}

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border">
            Dokumen ini diterbitkan secara digital oleh sistem PantauKerja.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
