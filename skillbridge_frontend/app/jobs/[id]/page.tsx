'use client'
// app/jobs/[id]/page.tsx

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Clock, Users, Zap, Calendar, Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'
import Navbar from '@/components/layout/Navbar'
import { jobService, applicationService } from '@/services'
import { useAuthStore } from '@/lib/store'
import type { CreateApplicationPayload } from '@/types'

const CAT_LABELS: Record<string, string> = {
  dev: 'Développement', design: 'Design', mobile: 'Mobile',
  data: 'Data & IA', marketing: 'Marketing', redaction: 'Rédaction', autre: 'Autre',
}
const LEVEL_LABELS: Record<string, string> = {
  beginner: 'Débutant', intermediate: 'Intermédiaire', expert: 'Expert',
}
const TYPE_LABELS: Record<string, string> = {
  fixed: 'Prix fixe', hourly: 'Tarif horaire', monthly: 'Mensuel',
}

export default function JobDetailPage() {
  const { id } = useParams()
  const router = useRouter()
  const { user } = useAuthStore()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', Number(id)],
    queryFn: () => jobService.getById(Number(id)),
    enabled: !!id,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Omit<CreateApplicationPayload, 'job'>>()

  const applyMutation = useMutation({
    mutationFn: (data: Omit<CreateApplicationPayload, 'job'>) =>
      applicationService.apply({
        ...data,
        job: Number(id),
        proposed_rate: Number(data.proposed_rate),
        estimated_days: Number(data.estimated_days),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] })
      toast.success('Candidature envoyée avec succès !')
      setShowModal(false)
      reset()
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.[0] || err?.response?.data?.detail || 'Erreur lors de la candidature'
      toast.error(msg)
    },
  })

  if (isLoading) {
    return (
      <>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-12">
          <div className="h-8 w-48 skeleton mb-8 rounded-lg" />
          <div className="h-64 skeleton rounded-2xl" />
        </div>
      </>
    )
  }

  if (!job) {
    return (
      <>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-20 text-center text-muted">
          <p className="text-4xl mb-4">🔍</p>
          <p className="font-semibold text-white text-lg">Mission introuvable</p>
          <Link href="/jobs" className="mt-4 inline-block text-accent hover:underline">← Retour aux missions</Link>
        </div>
      </>
    )
  }

  const timeAgo = formatDistanceToNow(new Date(job.created_at), { addSuffix: true, locale: fr })
  const isClient = user?.role === 'client'
  const isFreelance = user?.role === 'freelance'

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Back */}
        <button onClick={() => router.back()}
          className="flex items-center gap-2 text-muted hover:text-white text-sm mb-6 transition-colors group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          Retour aux missions
        </button>

        <div className="grid lg:grid-cols-3 gap-6">

          {/* ─── Contenu principal ─────────────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Header */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-accent/10 text-accent border border-accent/20">
                  {CAT_LABELS[job.category] || job.category}
                </span>
                {job.is_urgent && (
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                    <Zap size={11} /> Urgent
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg text-xs bg-white/5 text-muted border border-white/10">
                  {LEVEL_LABELS[job.level]}
                </span>
                <span className="px-2.5 py-1 rounded-lg text-xs bg-white/5 text-muted border border-white/10">
                  {TYPE_LABELS[job.job_type]}
                </span>
              </div>

              <h1 className="font-syne text-2xl font-extrabold tracking-tight mb-3">{job.title}</h1>

              <div className="flex flex-wrap gap-4 text-xs text-muted">
                <span className="flex items-center gap-1"><Clock size={12} /> {timeAgo}</span>
                <span className="flex items-center gap-1"><Users size={12} /> {job.application_count} candidatures</span>
                {job.duration_days && <span className="flex items-center gap-1"><Calendar size={12} /> {job.duration_days} jours</span>}
                <span>Publié par <span className="text-white">{job.client_name}</span></span>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
              <h2 className="font-syne font-bold text-base mb-4">Description du projet</h2>
              <p className="text-muted text-sm leading-relaxed whitespace-pre-line">{job.description}</p>
            </div>

            {/* Compétences */}
            {job.skills_required.length > 0 && (
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
                <h2 className="font-syne font-bold text-base mb-4">Compétences requises</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills_required.map(s => (
                    <span key={s.id} className="px-3 py-1.5 rounded-xl text-sm font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ─── Sidebar ───────────────────────────────────── */}
          <div className="space-y-4">

            {/* Budget card */}
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
              <div className="text-xs text-muted mb-1">Budget</div>
              <div className="font-syne text-2xl font-extrabold text-accent mb-1">{job.budget_display}</div>
              <div className="text-xs text-muted">{TYPE_LABELS[job.job_type]}</div>

              <div className="border-t border-white/[0.06] my-4" />

              {/* Stats */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Candidatures</span>
                  <span className="text-white font-medium">{job.application_count}</span>
                </div>
                {job.duration_days && (
                  <div className="flex justify-between text-muted">
                    <span>Durée estimée</span>
                    <span className="text-white font-medium">{job.duration_days} jours</span>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <span>Niveau</span>
                  <span className="text-white font-medium">{LEVEL_LABELS[job.level]}</span>
                </div>
              </div>

              <div className="border-t border-white/[0.06] my-4" />

              {/* CTA */}
              {!user && (
                <Link href="/auth/login"
                  className="w-full block text-center bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity">
                  Connectez-vous pour postuler
                </Link>
              )}
              {isFreelance && job.status === 'open' && (
                <button onClick={() => setShowModal(true)}
                  className="w-full bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold py-3 rounded-xl text-sm hover:opacity-90 transition-opacity">
                  Postuler à cette mission
                </button>
              )}
              {isClient && (
                <Link href="/dashboard/client"
                  className="w-full block text-center border border-white/10 text-muted py-3 rounded-xl text-sm hover:text-white hover:border-white/20 transition-all">
                  Gérer mes missions
                </Link>
              )}
              {job.status !== 'open' && (
                <div className="text-center text-muted text-sm py-2">Cette mission n'accepte plus de candidatures</div>
              )}
            </div>

            {/* Parcourir d'autres missions */}
            <Link href="/jobs"
              className="block bg-white/[0.02] border border-white/[0.06] rounded-2xl p-4 text-sm text-muted hover:text-accent hover:border-accent/30 transition-all text-center">
              ← Voir toutes les missions
            </Link>
          </div>
        </div>
      </main>

      {/* ─── Modal Postuler ──────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-white/[0.08] rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-syne font-bold text-lg">Postuler à cette mission</h3>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-white text-xl">✕</button>
            </div>

            <div className="bg-white/[0.03] rounded-xl p-3 mb-5">
              <p className="text-xs text-muted">Mission</p>
              <p className="font-medium text-sm text-white truncate">{job.title}</p>
              <p className="text-xs text-accent mt-0.5">{job.budget_display}</p>
            </div>

            <form onSubmit={handleSubmit(d => applyMutation.mutate(d))} className="space-y-4">
              <div>
                <label className="block text-sm text-muted mb-1.5">Votre offre (DT) *</label>
                <input
                  {...register('proposed_rate', { required: 'Champ requis' })}
                  type="number" placeholder="Ex: 750"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all"
                />
                {errors.proposed_rate && <p className="text-red-400 text-xs mt-1">{errors.proposed_rate.message}</p>}
              </div>

              <div>
                <label className="block text-sm text-muted mb-1.5">Délai estimé (jours) *</label>
                <input
                  {...register('estimated_days', { required: 'Champ requis' })}
                  type="number" placeholder="Ex: 14"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all"
                />
                {errors.estimated_days && <p className="text-red-400 text-xs mt-1">{errors.estimated_days.message}</p>}
              </div>

              <div>
                <label className="block text-sm text-muted mb-1.5">Lettre de motivation *</label>
                <textarea
                  {...register('cover_letter', { required: 'Champ requis', minLength: { value: 30, message: '30 caractères minimum' } })}
                  rows={4}
                  placeholder="Présentez-vous et expliquez pourquoi vous êtes le bon candidat pour ce projet..."
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all resize-none"
                />
                {errors.cover_letter && <p className="text-red-400 text-xs mt-1">{errors.cover_letter.message}</p>}
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-xl border border-white/[0.08] text-sm text-muted hover:text-white transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={applyMutation.isPending}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-accent to-emerald-400 text-bg text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity">
                  {applyMutation.isPending
                    ? <><Loader2 size={15} className="animate-spin" /> Envoi...</>
                    : 'Envoyer ma candidature'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}