'use client'
// app/chat/page.tsx — Liste des conversations

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { MessageCircle, Loader2 } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import { useAuthStore } from '@/lib/store'
import { useQuery } from '@tanstack/react-query'
import { jobService, applicationService } from '@/services'

export default function ChatListPage() {
  const { user }   = useAuthStore()
  const router     = useRouter()
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => { setHydrated(true) }, [])

  useEffect(() => {
    if (!hydrated) return
    if (!user) router.replace('/auth/login')
  }, [hydrated, user, router])

  // Pour un client : ses missions en cours
  const { data: myJobs } = useQuery({
    queryKey: ['my-jobs'],
    queryFn:  jobService.getMyJobs,
    enabled:  !!user && user.role === 'client',
  })

  // Pour un freelance : ses candidatures acceptées
  const { data: myApps } = useQuery({
    queryKey: ['my-applications'],
    queryFn:  applicationService.getMine,
    enabled:  !!user && user.role === 'freelance',
  })

  if (!hydrated || !user) {
    return (
      <>
        <Navbar />
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="animate-spin text-accent" />
        </div>
      </>
    )
  }

  const isClient     = user.role === 'client'
  const activeJobs   = (myJobs?.results || []).filter(j => j.status === 'in_progress' || j.status === 'completed')
  const acceptedApps = (myApps?.results || []).filter(a => a.status === 'accepted')

  const conversations = isClient
    ? activeJobs.map(j => ({
        roomId:    `job_${j.id}`,
        title:     j.title,
        subtitle:  `Mission ${j.status === 'in_progress' ? 'en cours' : 'terminée'}`,
        jobId:     j.id,
        status:    j.status,
      }))
    : acceptedApps.map(a => ({
        roomId:    `job_${a.job}`,
        title:     a.job_title,
        subtitle:  `Candidature acceptée`,
        jobId:     a.job,
        status:    'accepted',
      }))

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Messagerie</p>
          <h1 className="font-syne text-3xl font-extrabold tracking-tight">Mes conversations</h1>
          <p className="text-muted mt-1">Communiquez avec vos {isClient ? 'freelances' : 'clients'} en temps réel</p>
        </div>

        {conversations.length === 0 ? (
          <div className="text-center py-20 bg-white/[0.02] border border-white/[0.06] rounded-2xl text-muted">
            <MessageCircle size={40} className="mx-auto mb-4 opacity-30" />
            <p className="font-semibold text-white text-lg">Aucune conversation</p>
            <p className="text-sm mt-2 max-w-xs mx-auto">
              {isClient
                ? 'Acceptez une candidature pour démarrer une mission et discuter avec votre freelance.'
                : 'Votre conversation apparaîtra ici une fois votre candidature acceptée.'}
            </p>
            <Link href={isClient ? '/dashboard/client' : '/jobs'}
              className="mt-6 inline-block text-sm text-accent hover:underline">
              {isClient ? 'Voir mes missions →' : 'Parcourir les missions →'}
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {conversations.map(conv => (
              <Link key={conv.roomId} href={`/chat/${conv.roomId}`}
                className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 hover:border-accent/30 hover:bg-accent/5 transition-all group flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                  <MessageCircle size={20} className="text-indigo-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-white truncate group-hover:text-accent transition-colors">
                    {conv.title}
                  </div>
                  <div className="text-xs text-muted mt-0.5">{conv.subtitle}</div>
                </div>
                <div className={`text-xs px-2.5 py-1 rounded-lg border ${
                  conv.status === 'in_progress' || conv.status === 'accepted'
                    ? 'bg-accent/10 text-accent border-accent/20'
                    : 'bg-white/5 text-muted border-white/10'
                }`}>
                  {conv.status === 'in_progress' ? 'En cours' :
                   conv.status === 'accepted'     ? 'Actif'   :
                   conv.status === 'completed'    ? 'Terminé' : conv.status}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  )
}