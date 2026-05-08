// components/cards/FreelanceCard.tsx
import Link from 'next/link'
import { MapPin, Star } from 'lucide-react'
import type { FreelanceProfile } from '@/types'

const COLORS = ['#6366f1','#00d4aa','#f59e0b','#ec4899','#10b981','#8b5cf6','#3b82f6']

export default function FreelanceCard({ f }: { f: FreelanceProfile }) {
  const color   = COLORS[f.id % COLORS.length]
  const initials = f.full_name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()
  const rating  = parseFloat(f.average_rating) || 0

  return (
    <Link href={`/explore/${f.id}`}
      className="block bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5
                 hover:border-indigo-500/30 hover:-translate-y-1 hover:shadow-xl
                 hover:shadow-black/30 transition-all duration-200 relative group">

      {/* Badge disponible */}
      {f.availability && (
        <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-accent shadow-[0_0_0_3px_rgba(0,212,170,0.2)]" />
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-full flex items-center justify-center font-syne font-bold text-base flex-shrink-0"
          style={{ background: `${color}22`, color }}>
          {initials}
        </div>
        <div>
          <div className="font-semibold text-sm text-white">{f.full_name}</div>
          <div className="text-xs text-muted mt-0.5">{f.title || 'Freelance'}</div>
          {f.city && (
            <div className="flex items-center gap-1 text-xs text-muted mt-0.5">
              <MapPin size={10} /> {f.city}
            </div>
          )}
        </div>
      </div>

      {/* Skills */}
      {f.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {f.skills.slice(0,4).map(s => (
            <span key={s.id} className="px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              {s.name}
            </span>
          ))}
          {f.skills.length > 4 && (
            <span className="px-2 py-0.5 rounded-md text-xs text-muted border border-white/10">
              +{f.skills.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="font-syne font-bold text-accent text-lg">
          {f.hourly_rate} DT <span className="text-xs font-normal text-muted">/ h</span>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-amber-400 text-xs">
            <Star size={11} fill="currentColor" /> {rating.toFixed(1)}
          </div>
          <div className="text-xs text-muted">{f.total_jobs_done} missions</div>
        </div>
      </div>
    </Link>
  )
}