'use client'
// app/explore/[id]/page.tsx

import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Check, Globe, MapPin, Star } from 'lucide-react'
import { FaGithub, FaLinkedin } from 'react-icons/fa'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { freelanceService, reviewService } from '@/services'

const COLORS = ['#6366f1','#00d4aa','#f59e0b','#ec4899','#10b981','#8b5cf6','#3b82f6']

export default function FreelanceDetailPage() {
  const { id } = useParams()
  const router = useRouter()

  const { data: freelance, isLoading } = useQuery({
    queryKey: ['freelance', Number(id)],
    queryFn: () => freelanceService.getById(Number(id)),
    enabled: !!id,
  })

  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', 'freelance', Number(id)],
    queryFn: () => reviewService.getForFreelance(Number(id)),
    enabled: !!id,
  })

  if (isLoading) {
    return (
      <>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
          <div className="h-8 w-48 skeleton rounded-lg" />
          <div className="h-48 skeleton rounded-2xl" />
          <div className="h-32 skeleton rounded-2xl" />
        </div>
      </>
    )
  }

  if (!freelance) {
    return (
      <>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center text-muted">
          <p className="text-4xl mb-4">👤</p>
          <p className="font-semibold text-white text-lg">Freelance introuvable</p>
          <Link href="/explore" className="mt-4 inline-block text-accent hover:underline">← Retour</Link>
        </div>
      </>
    )
  }

  const color    = COLORS[freelance.id % COLORS.length]
  const initials = freelance.full_name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
  const rating   = parseFloat(freelance.average_rating) || 0
  const reviews  = reviewsData?.results || []

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        <button onClick={() => router.back()}
          className="flex items-center gap-2 text-muted hover:text-white text-sm mb-6 transition-colors group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Retour aux freelances
        </button>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ─── Contenu principal ─────────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Header profil */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
              <div className="flex items-start gap-5">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center font-syne font-bold text-2xl flex-shrink-0"
                  style={{ background: `${color}22`, color }}>
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-syne text-xl font-extrabold">{freelance.full_name}</h1>
                    {freelance.availability && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-accent/10 text-accent border border-accent/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Disponible
                      </span>
                    )}
                  </div>
                  <p className="text-muted text-sm mt-0.5">{freelance.title || 'Freelance'}</p>
                  {freelance.city && (
                    <p className="flex items-center gap-1 text-xs text-muted mt-1">
                      <MapPin size={11} /> {freelance.city}, {freelance.country}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-3 flex-wrap">
                    <span className="flex items-center gap-1 text-amber-400 text-sm font-medium">
                      <Star size={14} fill="currentColor" /> {rating.toFixed(1)}
                      <span className="text-muted font-normal">({reviews.length} avis)</span>
                    </span>
                    <span className="text-muted text-sm">{freelance.total_jobs_done} missions réalisées</span>
                  </div>
                </div>
              </div>

              {freelance.bio && (
                <>
                  <div className="border-t border-white/[0.06] my-4" />
                  <p className="text-muted text-sm leading-relaxed">{freelance.bio}</p>
                </>
              )}
            </div>

            {/* Compétences */}
            {freelance.skills.length > 0 && (
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
                <h2 className="font-syne font-bold text-base mb-4">Compétences</h2>
                <div className="flex flex-wrap gap-2">
                  {freelance.skills.map((s: any) => (
                    <span key={s.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      <Check size={12} /> {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Avis */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
              <h2 className="font-syne font-bold text-base mb-4">Avis clients ({reviews.length})</h2>
              {reviews.length === 0 ? (
                <p className="text-muted text-sm">Aucun avis pour le moment.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((r: any) => (
                    <div key={r.id} className="border-b border-white/[0.06] pb-4 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-sm">{r.client_name}</span>
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={12} className={i < r.rating ? 'text-amber-400' : 'text-white/10'}
                              fill={i < r.rating ? 'currentColor' : 'none'} />
                          ))}
                        </div>
                      </div>
                      <p className="text-muted text-sm">{r.comment}</p>
                      <div className="flex gap-4 mt-2 text-xs text-muted">
                        <span>Qualité: {r.rating_quality}/5</span>
                        <span>Communication: {r.rating_communication}/5</span>
                        <span>Délais: {r.rating_deadlines}/5</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ─── Sidebar ────────────────────────────────── */}
          <div className="space-y-4">
            {/* Tarif & CTA */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
              <div className="text-xs text-muted mb-1">Tarif horaire</div>
              <div className="font-syne text-3xl font-extrabold text-accent">
                {freelance.hourly_rate} <span className="text-base font-normal text-muted">DT/h</span>
              </div>

              <div className="border-t border-white/[0.06] my-4" />

              <div className="space-y-2 text-sm mb-4">
                <div className="flex justify-between text-muted">
                  <span>Missions réalisées</span>
                  <span className="text-white font-medium">{freelance.total_jobs_done}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Note moyenne</span>
                  <span className="text-amber-400 font-medium">⭐ {rating.toFixed(1)}/5</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>Disponibilité</span>
                  <span className={freelance.availability ? 'text-accent font-medium' : 'text-muted'}>
                    {freelance.availability ? 'Disponible' : 'Indisponible'}
                  </span>
                </div>
              </div>

              <Link href="/auth/login"
                className="w-full block text-center bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity">
                Contacter ce freelance
              </Link>
            </div>

            {/* Liens */}
            {(freelance.portfolio_url || freelance.github_url || freelance.linkedin_url) && (
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-semibold mb-3">Liens</h3>
                {freelance.portfolio_url && (
                  <a href={freelance.portfolio_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-muted hover:text-accent transition-colors">
                    <Globe size={14} /> Portfolio
                  </a>
                )}
                {freelance.github_url && (
                  <a href={freelance.github_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-muted hover:text-accent transition-colors">
                    <FaGithub size={14} /> GitHub
                  </a>
                )}
                {freelance.linkedin_url && (
                  <a href={freelance.linkedin_url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-muted hover:text-accent transition-colors">
                    <FaLinkedin size={14} /> LinkedIn
                  </a>
                )}
              </div>
            )}

            <Link href="/explore"
              className="block bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 text-sm text-muted hover:text-accent hover:border-accent/30 transition-all text-center">
              ← Voir tous les freelances
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}