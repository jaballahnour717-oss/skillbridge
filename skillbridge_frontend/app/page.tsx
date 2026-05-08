import Link from 'next/link'
import { ArrowRight, Zap, Shield, Star } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import StatsSection from '@/components/ui/StatsSection'

const CATEGORIES = [
  { icon: '💻', label: 'Développement Web',  slug: 'dev',       count: 420 },
  { icon: '🎨', label: 'Design UI/UX',       slug: 'design',    count: 285 },
  { icon: '📱', label: 'Mobile',             slug: 'mobile',    count: 198 },
  { icon: '📊', label: 'Data & IA',          slug: 'data',      count: 156 },
  { icon: '📝', label: 'Rédaction',          slug: 'redaction', count: 312 },
  { icon: '📣', label: 'Marketing Digital',  slug: 'marketing', count: 241 },
]

const FEATURES = [
  { icon: <Zap size={20} />,    title: 'Mise en relation rapide',   desc: 'Trouvez le bon profil en quelques minutes grâce à notre moteur de recherche.' },
  { icon: <Shield size={20} />, title: 'Paiement sécurisé',         desc: 'Système d\'escrow : votre argent est libéré uniquement à la livraison validée.' },
  { icon: <Star size={20} />,   title: 'Freelances vérifiés',       desc: 'Chaque profil est évalué par la communauté. Lisez les avis avant de choisir.' },
]

export default function HomePage() {
  return (
    <>
      <Navbar />

      {/* HERO */}
      <section className="relative min-h-[88vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-indigo-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/8 rounded-full blur-3xl" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center py-24">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/30 bg-accent/8 text-accent text-xs font-medium mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            La plateforme freelance #1 en Tunisie
          </div>
          <h1 className="font-syne text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.06] tracking-tight mb-6">
            Trouvez le talent parfait<br />
            pour votre{' '}
            <span className="bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent">projet</span>
          </h1>
          <p className="text-muted text-lg max-w-xl mx-auto leading-relaxed mb-10">
            SkillBridge connecte les clients ambitieux avec les meilleurs freelances tunisiens. Rapide, sécurisé et professionnel.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Link href="/explore" className="flex items-center gap-2 bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold px-7 py-3.5 rounded-xl text-base hover:opacity-90 transition-opacity">
              Trouver un freelance <ArrowRight size={16} />
            </Link>
            <Link href="/jobs" className="border border-white/10 text-white/80 px-7 py-3.5 rounded-xl text-base hover:border-accent/50 hover:text-accent transition-all">
              Parcourir les missions
            </Link>
          </div>
          <StatsSection />
        </div>
      </section>

      {/* CATÉGORIES */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Catégories populaires</p>
          <h2 className="font-syne text-3xl font-extrabold tracking-tight mb-3">Explorez par domaine</h2>
          <p className="text-muted mb-10 max-w-lg">De la tech au design, trouvez l'expertise dont vous avez besoin.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {CATEGORIES.map(cat => (
              <Link key={cat.slug} href={`/explore?category=${cat.slug}`}
                className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5 flex flex-col items-center gap-3 text-center hover:border-accent/30 hover:bg-accent/5 hover:-translate-y-1 transition-all duration-200 group">
                <span className="text-3xl group-hover:scale-110 transition-transform">{cat.icon}</span>
                <span className="text-sm font-medium">{cat.label}</span>
                <span className="text-xs text-muted">{cat.count} freelances</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Pourquoi SkillBridge ?</p>
          <h2 className="font-syne text-3xl font-extrabold tracking-tight mb-12">Conçu pour la confiance</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {FEATURES.map((f, i) => (
              <div key={i} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-6">
                <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent mb-4">{f.icon}</div>
                <h3 className="font-syne font-bold text-lg mb-2">{f.title}</h3>
                <p className="text-muted text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 to-accent/5 p-12 text-center overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 right-0 w-60 h-60 bg-indigo-500/20 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-40 h-40 bg-accent/15 rounded-full blur-3xl" />
            </div>
            <div className="relative z-10">
              <h2 className="font-syne text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">Prêt à vous lancer ?</h2>
              <p className="text-muted mb-8 max-w-md mx-auto">Rejoignez des milliers de professionnels qui font confiance à SkillBridge.</p>
              <div className="flex gap-4 justify-center flex-wrap">
                <Link href="/auth/register"
                  className="flex items-center gap-2 bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold px-8 py-3.5 rounded-xl text-base hover:opacity-90 transition-opacity">
                  Créer mon compte gratuitement <ArrowRight size={16} />
                </Link>
                <Link href="/explore"
                  className="border border-white/10 text-white/80 px-8 py-3.5 rounded-xl text-base hover:border-accent/50 hover:text-accent transition-all">
                  Explorer les freelances
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  )
}
