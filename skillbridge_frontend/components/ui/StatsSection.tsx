'use client'
// components/ui/StatsSection.tsx

import { useQuery } from '@tanstack/react-query'
import { userService } from '@/services'

export default function StatsSection() {
  const { data: stats } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: userService.getStats,
    staleTime: 60000,
  })

  const items = [
    { num: stats ? `${stats.total_freelances}+` : '2 400+', label: 'Freelances actifs' },
    { num: stats ? `${stats.total_completed}+` : '8 700+', label: 'Projets complétés' },
    { num: '98%',                                           label: 'Satisfaction client' },
    { num: stats ? `${stats.total_jobs}+`  : '150+',       label: 'Missions ouvertes' },
  ]

  return (
    <div className="flex flex-wrap justify-center gap-10 mt-16 pt-10 border-t border-white/[0.06]">
      {items.map((s, i) => (
        <div key={i} className="text-center">
          <div className="font-syne text-3xl font-extrabold text-white">{s.num}</div>
          <div className="text-xs text-muted mt-1">{s.label}</div>
        </div>
      ))}
    </div>
  )
}