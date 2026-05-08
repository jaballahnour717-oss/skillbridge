'use client'
// app/explore/page.tsx

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import FreelanceCard from '@/components/cards/FreelanceCard'
import { freelanceService, userService } from '@/services'
import { useDebounce } from '@/hooks'

const CATEGORIES = [
  { value: '',           label: 'Tous' },
  { value: 'dev',        label: '💻 Dev' },
  { value: 'design',     label: '🎨 Design' },
  { value: 'mobile',     label: '📱 Mobile' },
  { value: 'data',       label: '📊 Data' },
  { value: 'marketing',  label: '📣 Marketing' },
  { value: 'redaction',  label: '📝 Rédaction' },
]

export default function ExplorePage() {
  const [search,       setSearch]       = useState('')
  const [category,     setCategory]     = useState('')
  const [availOnly,    setAvailOnly]    = useState(false)
  const [maxRate,      setMaxRate]      = useState('')
  const [showFilters,  setShowFilters]  = useState(false)

  const debouncedSearch = useDebounce(search, 400)

  const { data, isLoading } = useQuery({
    queryKey: ['freelances', { search: debouncedSearch, category, availOnly, maxRate }],
    queryFn: () => freelanceService.getAll({
      search:       debouncedSearch || undefined,
      availability: availOnly || undefined,
      max_rate:     maxRate ? Number(maxRate) : undefined,
    }),
    staleTime: 30000,
  })

  const { data: skills } = useQuery({
    queryKey: ['skills'],
    queryFn: userService.getSkills,
    staleTime: Infinity,
  })

  const freelances = (data?.results || []).filter(f =>
    !category || f.skills.some(s => {
      const catMap: Record<string,string> = { dev:'dev', design:'design', mobile:'mobile', data:'data', marketing:'marketing', redaction:'redaction' }
      return s.category === catMap[category]
    })
  )

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

        {/* Header */}
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Freelances disponibles</p>
          <h1 className="font-syne text-3xl font-extrabold tracking-tight mb-2">
            Trouvez votre expert
          </h1>
          <p className="text-muted">{data?.count || 0} freelances disponibles</p>
        </div>

        {/* Search bar */}
        <div className="flex gap-3 mb-6">
          <div className="flex-1 flex items-center gap-3 bg-white/[0.03] border border-white/[0.08] rounded-xl px-4 py-3">
            <Search size={16} className="text-muted flex-shrink-0" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher par compétence, titre..."
              className="flex-1 bg-transparent text-sm text-white placeholder-muted outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-muted hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>
          <button onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm transition-all ${
              showFilters ? 'border-accent/50 bg-accent/8 text-accent' : 'border-white/[0.08] text-muted hover:text-white'
            }`}>
            <SlidersHorizontal size={16} /> Filtres
          </button>
        </div>

        {/* Filtres avancés */}
        {showFilters && (
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4 mb-6 flex flex-wrap gap-4 items-center">
            <label className="flex items-center gap-2 text-sm text-muted cursor-pointer">
              <input type="checkbox" checked={availOnly} onChange={e => setAvailOnly(e.target.checked)}
                className="accent-accent" />
              Disponible maintenant
            </label>
            <div className="flex items-center gap-2">
              <label className="text-sm text-muted">Tarif max :</label>
              <input type="number" value={maxRate} onChange={e => setMaxRate(e.target.value)}
                placeholder="ex: 50"
                className="w-24 bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-1.5 text-sm text-white outline-none focus:border-accent/50" />
              <span className="text-sm text-muted">DT/h</span>
            </div>
            {(availOnly || maxRate) && (
              <button onClick={() => { setAvailOnly(false); setMaxRate('') }}
                className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                <X size={12} /> Réinitialiser
              </button>
            )}
          </div>
        )}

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

        {/* Grille */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-52 rounded-2xl skeleton" />
            ))}
          </div>
        ) : freelances.length === 0 ? (
          <div className="text-center py-20 text-muted">
            <p className="text-4xl mb-4">🔍</p>
            <p className="font-semibold text-white">Aucun freelance trouvé</p>
            <p className="text-sm mt-1">Essayez d'autres filtres</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {freelances.map(f => <FreelanceCard key={f.id} f={f} />)}
          </div>
        )}
      </main>
      <Footer />
    </>
  )
}