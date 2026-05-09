'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X, LogOut, LayoutDashboard, MessageCircle, CreditCard } from 'lucide-react'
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

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')

  return (
    <nav className="sticky top-0 z-50 border-b border-white/[0.06] bg-bg/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link
            href="/"
            className="font-syne text-xl font-extrabold bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent"
          >
            SkillBridge
          </Link>

          {/* Nav links desktop */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(l => (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm transition-colors duration-200 ${
                  isActive(l.href)
                    ? 'text-white font-medium'
                    : 'text-muted hover:text-white'
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Right side desktop */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">

                {/* Chat */}
                <Link
                  href="/chat"
                  className={`flex items-center gap-1.5 text-sm transition-colors ${
                    isActive('/chat')
                      ? 'text-accent'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  <MessageCircle size={16} />
                  <span>Chat</span>
                </Link>

                {/* Paiements */}
                <Link
                  href="/payments"
                  className={`flex items-center gap-1.5 text-sm transition-colors ${
                    isActive('/payments')
                      ? 'text-accent'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  <CreditCard size={16} />
                  <span>Paiements</span>
                </Link>

                <div className="w-px h-4 bg-white/10" />

                {/* Dashboard */}
                <Link
                  href={
                    user.role === 'client'
                      ? '/dashboard/client'
                      : '/dashboard/freelance'
                  }
                  className={`flex items-center gap-1.5 text-sm transition-colors ${
                    isActive('/dashboard')
                      ? 'text-accent'
                      : 'text-muted hover:text-white'
                  }`}
                >
                  <LayoutDashboard size={16} />
                  <span>{user.first_name}</span>
                </Link>

                <div className="w-px h-4 bg-white/10" />

                {/* Role badge */}
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border ${
                    user.role === 'client'
                      ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20'
                      : 'bg-accent/10 text-accent border-accent/20'
                  }`}
                >
                  {user.role === 'client' ? 'Client' : 'Freelance'}
                </span>

                {/* Logout */}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-sm text-muted hover:text-red-400 transition-colors"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="text-sm text-muted hover:text-white transition-colors px-4 py-2 border border-white/10 rounded-lg hover:border-white/20"
                >
                  Connexion
                </Link>
                <Link
                  href="/auth/register"
                  className="text-sm font-semibold bg-gradient-to-r from-accent to-emerald-400 text-bg px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
                >
                  S'inscrire
                </Link>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden text-muted hover:text-white"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.06] bg-surface px-4 py-4 flex flex-col gap-3">
          {navLinks.map(l => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMobileOpen(false)}
              className={`text-sm py-2 ${
                isActive(l.href) ? 'text-white font-medium' : 'text-muted'
              }`}
            >
              {l.label}
            </Link>
          ))}

          {user && (
            <>
              <Link
                href="/chat"
                onClick={() => setMobileOpen(false)}
                className="text-sm text-muted py-2 flex items-center gap-2"
              >
                <MessageCircle size={15} /> Chat
              </Link>
              <Link
                href="/payments"
                onClick={() => setMobileOpen(false)}
                className="text-sm text-muted py-2 flex items-center gap-2"
              >
                <CreditCard size={15} /> Paiements
              </Link>
            </>
          )}

          <div className="border-t border-white/[0.06] pt-3 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={
                    user.role === 'client'
                      ? '/dashboard/client'
                      : '/dashboard/freelance'
                  }
                  onClick={() => setMobileOpen(false)}
                  className="text-sm text-white py-2"
                >
                  Dashboard ({user.first_name})
                </Link>
                <button
                  onClick={() => {
                    handleLogout()
                    setMobileOpen(false)
                  }}
                  className="text-sm text-red-400 py-2 text-left"
                >
                  Déconnexion
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm text-muted py-2"
                >
                  Connexion
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm text-accent py-2"
                >
                  S'inscrire
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}