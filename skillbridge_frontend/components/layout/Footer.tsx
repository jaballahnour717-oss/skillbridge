// components/layout/Footer.tsx
import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.06] py-10 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <span className="font-syne text-lg font-extrabold bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent">
              SkillBridge
            </span>
            <p className="text-muted text-xs mt-1">La plateforme freelance tunisienne</p>
          </div>
          <div className="flex gap-6 text-sm text-muted">
            <Link href="/explore" className="hover:text-white transition-colors">Explorer</Link>
            <Link href="/jobs"    className="hover:text-white transition-colors">Missions</Link>
            <Link href="/auth/register" className="hover:text-white transition-colors">S'inscrire</Link>
          </div>
          <p className="text-muted text-xs">© 2025 SkillBridge</p>
        </div>
      </div>
    </footer>
  )
}