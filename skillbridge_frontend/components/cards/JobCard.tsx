// components/cards/JobCard.tsx
import Link from 'next/link'
import { Clock, Users, Zap } from 'lucide-react'
import type { Job } from '@/types'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Débutant', intermediate: 'Intermédiaire', expert: 'Expert'
}
const CAT_LABELS: Record<string, string> = {
  dev: 'Développement', design: 'Design', mobile: 'Mobile',
  data: 'Data & IA', marketing: 'Marketing', redaction: 'Rédaction', autre: 'Autre'
}

export default function JobCard({ job }: { job: Job }) {
  const timeAgo = formatDistanceToNow(new Date(job.created_at), { addSuffix: true, locale: fr })

  return (
    <Link href={`/jobs/${job.id}`}
      className="block bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5
                 hover:border-accent/25 hover:translate-x-1 transition-all duration-200 group">
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1 min-w-0">
          {/* Badges */}
          <div className="flex flex-wrap gap-2 mb-2">
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-accent/10 text-accent border border-accent/20">
              {CAT_LABELS[job.category] || job.category}
            </span>
            {job.is_urgent && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                <Zap size={10} /> Urgent
              </span>
            )}
            <span className="px-2 py-0.5 rounded-md text-xs bg-white/5 text-muted border border-white/10">
              {LEVEL_LABELS[job.level]}
            </span>
          </div>

          {/* Titre */}
          <h3 className="font-semibold text-white text-base mb-1 group-hover:text-accent transition-colors line-clamp-2">
            {job.title}
          </h3>

          {/* Description */}
          <p className="text-muted text-sm line-clamp-2 mb-3">{job.description}</p>

          {/* Skills */}
          {job.skills_required.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {job.skills_required.slice(0,4).map(s => (
                <span key={s.id} className="px-2 py-0.5 rounded-md text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {s.name}
                </span>
              ))}
            </div>
          )}

          {/* Meta */}
          <div className="flex items-center gap-4 text-xs text-muted">
            <span className="flex items-center gap-1"><Clock size={11} /> {timeAgo}</span>
            <span className="flex items-center gap-1"><Users size={11} /> {job.application_count} candidatures</span>
            {job.duration_days && <span>{job.duration_days} jours</span>}
          </div>
        </div>

        {/* Budget */}
        <div className="text-right flex-shrink-0">
          <div className="font-syne font-bold text-accent text-lg whitespace-nowrap">
            {job.budget_display}
          </div>
          <div className="text-xs text-muted mt-0.5">
            {job.job_type === 'fixed' ? 'Prix fixe' : job.job_type === 'hourly' ? '/ heure' : '/ mois'}
          </div>
        </div>
      </div>
    </Link>
  )
}