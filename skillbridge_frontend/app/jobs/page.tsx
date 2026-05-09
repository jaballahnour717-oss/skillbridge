'use client'
// app/jobs/page.tsx

import { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Search, Plus, X, Zap } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import JobCard from '@/components/cards/JobCard'
import { jobService } from '@/services'
import { useAuthStore } from '@/lib/store'
import { useDebounce } from '@/hooks'
import type { JobCategory } from '@/types'

const CATEGORIES = [
  { value: '' as JobCategory | '',    label: 'Toutes' },
  { value: 'dev' as JobCategory,      label: '💻 Dev' },
  { value: 'design' as JobCategory,   label: '🎨 Design' },
  { value: 'mobile' as JobCategory,   label: '📱 Mobile' },
  { value: 'data' as JobCategory,     label: '📊 Data' },
  { value: 'marketing' as JobCategory,label: '📣 Marketing' },
  { value: 'redaction' as JobCategory,label: '📝 Rédaction' },
]

export default function JobsPage() {
  const [search,    setSearch]    = useState('')
  const [category,  setCategory]  = useState<JobCategory | ''>('')
  const [urgentOnly, setUrgentOnly] = useState(false)
  const debouncedSearch = useDebounce(search, 400)
  const { user } = useAuthStore()

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', { search: debouncedSearch, category, urgentOnly }],
    queryFn: () => jobService.getAll({
      search:     debouncedSearch || undefined,
      category:   category || undefined,
      is_urgent:  urgentOnly || undefined,
    }),
    staleTime: 30000,
  })

  const jobs = data?.results || []

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* Header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Missions disponibles</p>
            <h1 className="font-syne text-3xl font-extrabold tracking-tight mb-2">Trouvez une mission</h1>
            <p className="text-muted">{data?.count || 0} missions ouvertes</p>
          </div>
          {user?.role === 'client' && (
            <Link href="/dashboard/client"
              className="flex items-center gap-2 bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold px-5 py-2.5 rounded-xl text-sm hover:opacity-90 transition-opacity">
              <Plus size={16} /> Publier une mission
            </Link>
          )}
        </div>

        {/* Search */}
        <div className="flex gap-3 mb-6 flex-wrap">
          <div className="flex-1 min-w-64 flex items-center gap-3 bg-white/[0.03] border border-white/[0.08] rounded-xl px-4 py-3">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher une mission..."
              className="flex-1 bg-transparent text-sm text-white placeholder-muted outline-none" />
            {search && <button onClick={() => setSearch('')} className="text-muted hover:text-white"><X size={14} /></button>}
          </div>
          <button onClick={() => setUrgentOnly(!urgentOnly)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm transition-all ${
              urgentOnly ? 'border-red-500/50 bg-red-500/10 text-red-400' : 'border-white/[0.08] text-muted hover:text-white'
            }`}>
            <Zap size={15} /> Urgent
          </button>
        </div>

        {/* Catégories */}
        <div className="flex gap-2 flex-wrap mb-8">
          {CATEGORIES.map(c => (
            <button key={c.value} onClick={() => setCategory(c.value)}
              className={`px-4 py-2 rounded-xl text-sm transition-all border ${
                category === c.value
                  ? 'border-accent/50 bg-accent/10 text-accent'
                  : 'border-white/[0.08] text-muted hover:text-white hover:border-white/20'
              }`}>
              {c.label}
            </button>
          ))}
        </div>

        {/* Liste */}
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[...Array(5)].map((_, i) => <div key={i} className="h-40 rounded-2xl skeleton" />)}
          </div>
        ) : jobs.length === 0 ? (
          <div className="text-center py-20 text-muted">
            <p className="text-4xl mb-4">📭</p>
            <p className="font-semibold text-white">Aucune mission trouvée</p>
            <p className="text-sm mt-1">Essayez d'autres filtres</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {jobs.map(job => <JobCard key={job.id} job={job} />)}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}