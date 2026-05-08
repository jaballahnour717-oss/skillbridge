'use client'
// app/auth/register/page.tsx

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2, Briefcase, Code } from 'lucide-react'
import toast from 'react-hot-toast'
import { authService } from '@/services'

const schema = z.object({
  first_name: z.string().min(2, 'Prénom requis'),
  last_name:  z.string().min(2, 'Nom requis'),
  email:      z.string().email('Email invalide'),
  role:       z.enum(['client', 'freelance']),
  password:   z.string().min(8, '8 caractères minimum'),
  password2:  z.string(),
}).refine(d => d.password === d.password2, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['password2'],
})
type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const router = useRouter()

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'client' },
  })

  const role = watch('role')

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      await authService.register(data)
      toast.success('Compte créé ! Connectez-vous.')
      router.push('/auth/login')
    } catch (err: any) {
      const d = err?.response?.data
      if (d && typeof d === 'object') {
        const msgs = Object.values(d).flat()
        toast.error((msgs as string[])[0] || 'Erreur lors de l\'inscription')
      } else {
        toast.error('Erreur lors de l\'inscription')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-12">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent/8 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="font-syne text-2xl font-extrabold bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent">
            SkillBridge
          </Link>
          <h1 className="font-syne text-2xl font-bold mt-4 text-white">Créer un compte</h1>
          <p className="text-muted text-sm mt-1">Rejoignez SkillBridge gratuitement</p>
        </div>

        <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Rôle */}
            <div>
              <label className="block text-sm text-muted mb-2">Je suis</label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'client',   label: 'Client',   desc: 'Je cherche des talents', icon: <Briefcase size={18} /> },
                  { value: 'freelance', label: 'Freelance', desc: 'Je cherche des missions', icon: <Code size={18} /> },
                ].map(r => (
                  <button key={r.value} type="button"
                    onClick={() => setValue('role', r.value as 'client' | 'freelance')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      role === r.value
                        ? 'border-accent/50 bg-accent/8 text-white'
                        : 'border-white/[0.08] text-muted hover:border-white/20'
                    }`}>
                    <div className={`mb-1 ${role === r.value ? 'text-accent' : ''}`}>{r.icon}</div>
                    <div className="font-medium text-sm">{r.label}</div>
                    <div className="text-xs text-muted mt-0.5">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Nom / Prénom */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-muted mb-1.5">Prénom</label>
                <input {...register('first_name')} placeholder="Ahmed"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
                {errors.first_name && <p className="text-red-400 text-xs mt-1">{errors.first_name.message}</p>}
              </div>
              <div>
                <label className="block text-sm text-muted mb-1.5">Nom</label>
                <input {...register('last_name')} placeholder="Ben Salah"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
                {errors.last_name && <p className="text-red-400 text-xs mt-1">{errors.last_name.message}</p>}
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm text-muted mb-1.5">Email</label>
              <input {...register('email')} type="email" placeholder="vous@exemple.com"
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm text-muted mb-1.5">Mot de passe</label>
              <div className="relative">
                <input {...register('password')} type={showPass ? 'text' : 'password'} placeholder="8 caractères minimum"
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm text-muted mb-1.5">Confirmer le mot de passe</label>
              <input {...register('password2')} type="password" placeholder="••••••••"
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 transition-all" />
              {errors.password2 && <p className="text-red-400 text-xs mt-1">{errors.password2.message}</p>}
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50">
              {loading ? <><Loader2 size={16} className="animate-spin" /> Création...</> : 'Créer mon compte'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-muted mt-5">
          Déjà un compte ?{' '}
          <Link href="/auth/login" className="text-accent hover:underline">Se connecter</Link>
        </p>
      </div>
    </div>
  )
}