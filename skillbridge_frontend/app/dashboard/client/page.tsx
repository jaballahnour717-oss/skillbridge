'use client'
// app/dashboard/client/page.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Briefcase, Users, CheckCircle, Loader2, Eye } from 'lucide-react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import Navbar from '@/components/layout/Navbar'
import { useAuthStore } from '@/lib/store'
import { jobService, applicationService, userService } from '@/services'
import type { CreateJobPayload } from '@/types'

export default function ClientDashboard() {
  const { user } = useAuthStore()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'jobs' | 'new'>('jobs')
  const [selectedJob, setSelectedJob] = useState<number | null>(null)

  // ✅ useEffect prevents SSR/hydration mismatch — user is null on first render
  useEffect(() => {
    if (user && user.role !== 'client') {
      router.replace('/dashboard/freelance')
    }
  }, [user, router])

  const { data: myJobs, isLoading: jobsLoading } = useQuery({
    queryKey: ['my-jobs'],
    queryFn: jobService.getMyJobs,
    enabled: !!user,
  })

  const { data: applications } = useQuery({
    queryKey: ['applications', selectedJob],
    queryFn: () => applicationService.getForJob(selectedJob!),
    enabled: !!selectedJob,
  })

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: userService.getSkills,
    staleTime: Infinity,
  })

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateJobPayload>()

  const createJob = useMutation({
    mutationFn: jobService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-jobs'] })
      toast.success('Mission publiée !')
      reset()
      setActiveTab('jobs')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'Erreur lors de la création')
    },
  })

  const acceptApp = useMutation({
    mutationFn: applicationService.accept,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['applications', selectedJob] })
      queryClient.invalidateQueries({ queryKey: ['my-jobs'] })
      toast.success('Candidature acceptée ! Mission démarrée.')
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || 'Erreur'),
  })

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

  // ✅ Show nothing while redirecting a freelancer away
  if (user.role !== 'client') return null

  const jobs = myJobs?.results || []
  const apps = applications?.results || []

  const STATUS_STYLES: Record<string, string> = {
    open:        'bg-accent/10 text-accent border-accent/20',
    in_progress: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
    completed:   'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    cancelled:   'bg-red-500/10 text-red-400 border-red-500/20',
    draft:       'bg-white/5 text-muted border-white/10',
  }
  const STATUS_LABELS: Record<string, string> = {
    open: 'Ouverte', in_progress: 'En cours', completed: 'Terminée', cancelled: 'Annulée', draft: 'Brouillon'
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
          <p className="text-muted mt-1">Gérez vos missions et candidatures</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          {[
            { icon: <Briefcase size={18} />, label: 'Missions publiées', val: user?.client_profile?.total_jobs_posted || jobs.length },
            { icon: <Users size={18} />,     label: 'En cours',          val: jobs.filter(j => j.status === 'in_progress').length },
            { icon: <CheckCircle size={18} />,label: 'Terminées',        val: jobs.filter(j => j.status === 'completed').length },
          ].map((s, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
              <div className="text-accent mb-2">{s.icon}</div>
              <div className="font-syne text-2xl font-bold">{s.val}</div>
              <div className="text-xs text-muted mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: 'jobs', label: 'Mes missions' },
            { id: 'new',  label: '+ Nouvelle mission' },
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                activeTab === t.id
                  ? 'border-accent/50 bg-accent/10 text-accent'
                  : 'border-white/[0.08] text-muted hover:text-white'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ─── Mes missions ─────────────────────────────────── */}
        {activeTab === 'jobs' && (
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Liste missions */}
            <div>
              <h2 className="font-semibold text-sm text-muted mb-3">Toutes les missions ({jobs.length})</h2>
              {jobsLoading ? (
                <div className="flex flex-col gap-3">
                  {[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-xl skeleton" />)}
                </div>
              ) : jobs.length === 0 ? (
                <div className="text-center py-12 text-muted bg-white/[0.02] rounded-2xl border border-white/[0.06]">
                  <Briefcase size={32} className="mx-auto mb-3 opacity-30" />
                  <p className="font-medium text-white">Aucune mission encore</p>
                  <p className="text-sm mt-1">Publiez votre première mission</p>
                  <button onClick={() => setActiveTab('new')}
                    className="mt-4 text-sm text-accent hover:underline">Créer une mission →</button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {jobs.map(job => (
                    <div key={job.id}
                      onClick={() => setSelectedJob(selectedJob === job.id ? null : job.id)}
                      className={`bg-white/[0.03] border rounded-xl p-4 cursor-pointer transition-all ${
                        selectedJob === job.id ? 'border-accent/40' : 'border-white/[0.06] hover:border-white/20'
                      }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm text-white truncate">{job.title}</div>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`px-2 py-0.5 rounded-md text-xs border ${STATUS_STYLES[job.status]}`}>
                              {STATUS_LABELS[job.status]}
                            </span>
                            <span className="text-xs text-muted">{job.application_count} candidature(s)</span>
                            <span className="text-xs text-accent font-medium">{job.budget_display}</span>
                          </div>
                        </div>
                        <Eye size={15} className="text-muted flex-shrink-0 mt-0.5" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Candidatures */}
            <div>
              <h2 className="font-semibold text-sm text-muted mb-3">
                {selectedJob ? `Candidatures (${apps.length})` : 'Sélectionnez une mission'}
              </h2>
              {!selectedJob ? (
                <div className="text-center py-12 text-muted bg-white/[0.02] rounded-2xl border border-white/[0.06]">
                  <Users size={32} className="mx-auto mb-3 opacity-30" />
                  <p className="text-sm">Cliquez sur une mission pour voir ses candidatures</p>
                </div>
              ) : apps.length === 0 ? (
                <div className="text-center py-12 text-muted bg-white/[0.02] rounded-2xl border border-white/[0.06]">
                  <p className="text-sm">Aucune candidature encore</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {apps.map(app => (
                    <div key={app.id} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="font-medium text-sm text-white">{app.freelance_name}</div>
                          <div className="text-xs text-muted">⭐ {app.freelance_rating} · {app.estimated_days} jours</div>
                        </div>
                        <div className="text-right">
                          <div className="font-syne font-bold text-accent">{app.proposed_rate} DT</div>
                          <span className={`text-xs px-2 py-0.5 rounded-md border ${
                            app.status === 'pending'  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            app.status === 'accepted' ? 'bg-accent/10 text-accent border-accent/20' :
                            'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}>
                            {app.status === 'pending' ? 'En attente' : app.status === 'accepted' ? 'Acceptée' : 'Refusée'}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted line-clamp-2 mb-3">{app.cover_letter}</p>
                      {app.status === 'pending' && (
                        <button onClick={() => acceptApp.mutate(app.id)}
                          disabled={acceptApp.isPending}
                          className="w-full py-2 rounded-lg bg-accent/10 border border-accent/30 text-accent text-xs font-semibold hover:bg-accent/20 transition-colors flex items-center justify-center gap-1">
                          {acceptApp.isPending ? <><Loader2 size={12} className="animate-spin" /> Acceptation...</> : <><CheckCircle size={12} /> Accepter cette candidature</>}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Nouvelle mission ─────────────────────────────── */}
        {activeTab === 'new' && (
          <div className="max-w-2xl">
            <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
              <h2 className="font-syne font-bold text-lg mb-5">Publier une nouvelle mission</h2>
              <form onSubmit={handleSubmit(d => createJob.mutate({ ...d, skill_ids: [], is_urgent: d.is_urgent || false }))}
                className="space-y-4">

                <div>
                  <label className="block text-sm text-muted mb-1.5">Titre de la mission *</label>
                  <input {...register('title', { required: true })} placeholder="Ex: Développeur React pour site e-commerce"
                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
                </div>

                <div>
                  <label className="block text-sm text-muted mb-1.5">Description *</label>
                  <textarea {...register('description', { required: true })} rows={4}
                    placeholder="Décrivez votre projet, les livrables attendus..."
                    className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all resize-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Catégorie *</label>
                    <select {...register('category', { required: true })}
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all">
                      <option value="dev">Développement</option>
                      <option value="design">Design</option>
                      <option value="mobile">Mobile</option>
                      <option value="data">Data & IA</option>
                      <option value="marketing">Marketing</option>
                      <option value="redaction">Rédaction</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Type *</label>
                    <select {...register('job_type', { required: true })}
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all">
                      <option value="fixed">Prix fixe</option>
                      <option value="hourly">Tarif horaire</option>
                      <option value="monthly">Mensuel</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Budget min (DT) *</label>
                    <input {...register('budget_min', { required: true, valueAsNumber: true })} type="number" placeholder="500"
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Budget max (DT)</label>
                    <input {...register('budget_max', { valueAsNumber: true })} type="number" placeholder="1000"
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Niveau requis</label>
                    <select {...register('level')}
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all">
                      <option value="beginner">Débutant</option>
                      <option value="intermediate">Intermédiaire</option>
                      <option value="expert">Expert</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-muted mb-1.5">Durée (jours)</label>
                    <input {...register('duration_days', { valueAsNumber: true })} type="number" placeholder="30"
                      className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all" />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input {...register('is_urgent')} type="checkbox" className="accent-red-500" />
                  <span className="text-sm text-muted">Mission urgente</span>
                </label>

                <button type="submit" disabled={createJob.isPending}
                  className="w-full bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50">
                  {createJob.isPending ? <><Loader2 size={16} className="animate-spin" /> Publication...</> : <><Plus size={16} /> Publier la mission</>}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </>
  )
}