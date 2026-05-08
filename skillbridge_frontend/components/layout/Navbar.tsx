'use client'
// components/layout/Navbar.tsx

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X, LogOut, LayoutDashboard, User } from 'lucide-react'
import { useAuthStore } from '@/lib/store'
import { authService } from '@/services'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname  = usePathname()
  const router    = useRouter()
  const { user, logout } = useAuthStore()

  const handleLogout = async () => {
    const refresh = localStorage.getItem('refresh_token')
    if (refresh) {
      try { await authService.logout(refresh) } catch {}
    }
    logout()
    router.push('/')
  }

  const navLinks = [
    { href: '/explore', label: 'Explorer' },
    { href: '/jobs',    label: 'Missions' },
  ]

  return (
    <nav className="sticky top-0 z-50 border-b border-white/[0.06] bg-bg/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link href="/" className="font-syne text-xl font-extrabold bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent">
            SkillBridge
          </Link>

          {/* Nav links desktop */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(l => (
              <Link key={l.href} href={l.href}
                className={`text-sm transition-colors duration-200 ${pathname === l.href ? 'text-white font-medium' : 'text-muted hover:text-white'}`}>
                {l.label}
              </Link>
            ))}
          </div>

          {/* Auth buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  href={user.role === 'client' ? '/dashboard/client' : '/dashboard/freelance'}
                  className="flex items-center gap-2 text-sm text-muted hover:text-white transition-colors">
                  <LayoutDashboard size={16} />
                  Dashboard
                </Link>
                <div className="w-px h-4 bg-white/10" />
                <span className="text-sm text-white font-medium">{user.first_name}</span>
                <button onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm text-muted hover:text-red-400 transition-colors">
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <>
                <Link href="/auth/login"
                  className="text-sm text-muted hover:text-white transition-colors px-4 py-2 border border-white/10 rounded-lg hover:border-white/20">
                  Connexion
                </Link>
                <Link href="/auth/register"
                  className="text-sm font-semibold bg-gradient-to-r from-accent to-emerald-400 text-bg px-4 py-2 rounded-lg hover:opacity-90 transition-opacity">
                  S'inscrire
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden text-muted hover:text-white" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.06] bg-surface px-4 py-4 flex flex-col gap-3">
          {navLinks.map(l => (
            <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)}
              className="text-sm text-muted hover:text-white py-2">{l.label}</Link>
          ))}
          <div className="border-t border-white/[0.06] pt-3 flex flex-col gap-2">
            {user ? (
              <>
                <Link href={user.role === 'client' ? '/dashboard/client' : '/dashboard/freelance'}
                  className="text-sm text-white py-2">Dashboard</Link>
                <button onClick={handleLogout} className="text-sm text-red-400 py-2 text-left">Déconnexion</button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="text-sm text-muted py-2">Connexion</Link>
                <Link href="/auth/register" className="text-sm text-accent py-2">S'inscrire</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}