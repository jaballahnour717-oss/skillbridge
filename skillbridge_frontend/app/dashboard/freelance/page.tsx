'use client'
// app/dashboard/freelance/page.tsx

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Briefcase, Clock, CheckCircle, Star, Loader2, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import { useAuthStore } from '@/lib/store'
import { applicationService, jobService } from '@/services'
import type { CreateApplicationPayload } from '@/types'

export default function FreelanceDashboard() {
  const { user } = useAuthStore()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [applyModal, setApplyModal] = useState<number | null>(null)

  // ✅ useEffect prevents SSR/hydration mismatch — user is null on first render
  useEffect(() => {
    if (user && user.role !== 'freelance') {
      router.replace('/dashboard/client')
    }
  }, [user, router])

  const { data: myApps, isLoading } = useQuery({
    queryKey: ['my-applications'],
    queryFn: applicationService.getMine,
    enabled: !!user,
  })

  const { data: openJobs } = useQuery({
    queryKey: ['jobs', { status: 'open' }],
    queryFn: () => jobService.getAll({ status: 'open' }),
  })

  const { register, handleSubmit, reset } = useForm<Omit<CreateApplicationPayload, 'job'>>()

  const applyMutation = useMutation({
    mutationFn: applicationService.apply,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] })
      toast.success('Candidature envoyée !')
      setApplyModal(null)
      reset()
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.[0] || err?.response?.data?.detail || 'Erreur lors de la candidature')
    },
  })

  const withdrawMutation = useMutation({
    mutationFn: applicationService.withdraw,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-applications'] })
      toast.success('Candidature retirée.')
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || 'Erreur'),
  })

  const apps    = myApps?.results   || []
  const jobs    = openJobs?.results || []
  const profile = user?.freelance_profile

  // ✅ Show loading state while user is being hydrated from localStorage
  if (!user) {
    return (
      <>
        <Navbar />
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 size={24} className="animate-spin text-accent" />
        </div>
      </>
    )
  }

  // ✅ Show nothing while redirecting a client away
  if (user.role !== 'freelance') return null

  const STATUS_STYLES: Record<string, string> = {
    pending:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
    accepted:  'bg-accent/10 text-accent border-accent/20',
    rejected:  'bg-red-500/10 text-red-400 border-red-500/20',
    withdrawn: 'bg-white/5 text-muted border-white/10',
  }
  const STATUS_LABELS: Record<string, string> = {
    pending: 'En attente', accepted: 'Acceptée', rejected: 'Refusée', withdrawn: 'Retirée'
  }

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Tableau de bord</p>
          <h1 className="font-syne text-3xl font-extrabold tracking-tight">
            Bonjour, {user?.first_name} 👋
          </h1>
          <p className="text-muted mt-1">{profile?.title || 'Freelance'}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { icon: <Briefcase size={18} />,   label: 'Missions réalisées', val: profile?.total_jobs_done || 0 },
            { icon: <Clock size={18} />,        label: 'Candidatures',       val: apps.length },
            { icon: <CheckCircle size={18} />,  label: 'Acceptées',          val: apps.filter(a => a.status === 'accepted').length },
            { icon: <Star size={18} />,         label: 'Note moyenne',       val: profile?.average_rating || '—' },
          ].map((s, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
              <div className="text-accent mb-2">{s.icon}</div>
              <div className="font-syne text-2xl font-bold">{s.val}</div>
              <div className="text-xs text-muted mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Mes candidatures */}
          <div>
            <h2 className="font-syne font-bold text-lg mb-4">Mes candidatures</h2>
            {isLoading ? (
              <div className="flex flex-col gap-3">
                {[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-xl skeleton" />)}
              </div>
            ) : apps.length === 0 ? (
              <div className="text-center py-12 text-muted bg-white/[0.02] rounded-2xl border border-white/[0.06]">
                <Clock size={32} className="mx-auto mb-3 opacity-30" />
                <p className="font-medium text-white">Aucune candidature</p>
                <p className="text-sm mt-1">Parcourez les missions disponibles</p>
                <Link href="/jobs" className="mt-4 inline-block text-sm text-accent hover:underline">
                  Voir les missions →
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {apps.map(app => (
                  <div key={app.id} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-white truncate">{app.job_title}</div>
                        <div className="text-xs text-muted mt-0.5">
                          Offre : <span className="text-accent font-medium">{app.proposed_rate} DT</span>
                          {' · '}{app.estimated_days} jours
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-md text-xs border flex-shrink-0 ${STATUS_STYLES[app.status]}`}>
                        {STATUS_LABELS[app.status]}
                      </span>
                    </div>
                    {app.status === 'pending' && (
                      <button onClick={() => withdrawMutation.mutate(app.id)}
                        disabled={withdrawMutation.isPending}
                        className="mt-2 text-xs text-muted hover:text-red-400 flex items-center gap-1 transition-colors">
                        <X size={11} /> Retirer la candidature
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Missions ouvertes */}
          <div>
            <h2 className="font-syne font-bold text-lg mb-4">Missions recommandées</h2>
            <div className="flex flex-col gap-3">
              {jobs.slice(0, 5).map(job => {
                const alreadyApplied = apps.some(a => a.job === job.id)
                return (
                  <div key={job.id} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-white truncate">{job.title}</div>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {job.is_urgent && <span className="text-xs text-red-400">⚡ Urgent</span>}
                          <span className="text-xs text-accent font-medium">{job.budget_display}</span>
                          <span className="text-xs text-muted">{job.application_count} candidatures</span>
                        </div>
                      </div>
                      {alreadyApplied ? (
                        <span className="text-xs text-muted flex-shrink-0">Postulé ✓</span>
                      ) : (
                        <button onClick={() => setApplyModal(job.id)}
                          className="text-xs bg-accent/10 border border-accent/30 text-accent px-3 py-1.5 rounded-lg hover:bg-accent/20 transition-colors flex-shrink-0">
                          Postuler
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              <Link href="/jobs" className="text-sm text-accent text-center py-2 hover:underline">
                Voir toutes les missions →
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Modal postuler */}
      {applyModal !== null && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-white/[0.08] rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-syne font-bold text-lg">Postuler à cette mission</h3>
              <button onClick={() => setApplyModal(null)} className="text-muted hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit(d => applyMutation.mutate({ ...d, job: applyModal!, proposed_rate: Number(d.proposed_rate), estimated_days: Number(d.estimated_days) }))}
              className="space-y-4">
              <div>
                <label className="block text-sm text-muted mb-1.5">Votre offre (DT)</label>
                <input {...register('proposed_rate', { required: true })} type="number" placeholder="750"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all" />
              </div>
              <div>
                <label className="block text-sm text-muted mb-1.5">Délai estimé (jours)</label>
                <input {...register('estimated_days', { required: true })} type="number" placeholder="14"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all" />
              </div>
              <div>
                <label className="block text-sm text-muted mb-1.5">Lettre de motivation</label>
                <textarea {...register('cover_letter', { required: true })} rows={4}
                  placeholder="Présentez-vous et expliquez pourquoi vous êtes le bon candidat..."
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all resize-none" />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setApplyModal(null)}
                  className="flex-1 py-3 rounded-xl border border-white/[0.08] text-sm text-muted hover:text-white transition-colors">
                  Annuler
                </button>
                <button type="submit" disabled={applyMutation.isPending}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-accent to-emerald-400 text-bg text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50">
                  {applyMutation.isPending ? <><Loader2 size={15} className="animate-spin" /> Envoi...</> : 'Envoyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}