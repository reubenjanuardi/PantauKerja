'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { X, FileText, Loader2, ImagePlus } from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { submitReport } from '@/app/dashboard/employee/actions'

const CATEGORIES = [
  { value: 'Umum', label: '📋 Umum' },
  { value: 'Kebersihan', label: '🧹 Kebersihan' },
  { value: 'Keamanan', label: '🛡️ Keamanan' },
  { value: 'Logistik', label: '📦 Logistik' },
]

interface Props {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function ReportDrawer({ open, onClose, onSuccess }: Props) {
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('Umum')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!content.trim()) {
      toast.error('Deskripsi aktivitas tidak boleh kosong.')
      return
    }
    if (content.trim().length < 10) {
      toast.error('Deskripsi terlalu pendek, minimal 10 karakter.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await submitReport(content, category)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Laporan berhasil dikirim! ✅')
        setContent('')
        setCategory('Umum')
        onSuccess()
      }
    } catch {
      toast.error('Gagal mengirim laporan. Coba lagi.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    if (isSubmitting) return
    onClose()
  }

  return (
    <Sheet open={open} onOpenChange={(v) => !v && handleClose()}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="rounded-t-2xl max-h-[90dvh] overflow-y-auto px-5 pb-8"
      >
        <SheetHeader className="mb-5 text-left">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileText className="w-4.5 h-4.5 text-primary" />
              </div>
              <div>
                <SheetTitle className="text-base">Laporan Aktivitas Baru</SheetTitle>
                <SheetDescription className="text-xs mt-0.5">
                  Catat kegiatan yang baru saja kamu lakukan.
                </SheetDescription>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted transition-colors text-muted-foreground mt-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </SheetHeader>

        <div className="space-y-5">
          {/* Category */}
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Kategori
            </label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full h-11 rounded-xl text-sm">
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Deskripsi Aktivitas
            </label>
            <Textarea
              placeholder="Contoh: Menerima kiriman barang untuk sekretariat, sudah disimpan di gudang lantai 1."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              className="rounded-xl text-sm leading-relaxed resize-none"
              disabled={isSubmitting}
            />
            <p className="text-xs text-muted-foreground mt-1.5 text-right">
              {content.length} karakter
            </p>
          </div>

          {/* Photo upload placeholder */}
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">
              Foto (opsional)
            </label>
            <button
              type="button"
              disabled
              className="w-full h-24 rounded-xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 text-muted-foreground/60 cursor-not-allowed"
            >
              <ImagePlus className="w-6 h-6" />
              <span className="text-xs">Upload foto — segera hadir</span>
            </button>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !content.trim()}
            className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground font-semibold rounded-xl transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ minHeight: 52 }}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Mengirim...
              </>
            ) : (
              'Kirim Laporan'
            )}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
