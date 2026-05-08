'use client'
// app/auth/login/page.tsx

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { authService, userService } from '@/services'
import { useAuthStore } from '@/lib/store'

const schema = z.object({
  email:    z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
})
type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const router = useRouter()
  const { setTokens, setUser } = useAuthStore()

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    try {
      const tokens = await authService.login(data)
      setTokens(tokens.access, tokens.refresh)
      const me = await userService.me()
      setUser(me)
      toast.success(`Bienvenue ${me.first_name} !`)
      // Use replace instead of push so back button doesn't go back to login
      router.replace(me.role === 'client' ? '/dashboard/client' : '/dashboard/freelance')
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Email ou mot de passe incorrect.'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const fillTestAccount = (email: string, password: string) => {
    // Use react-hook-form's setValue so the form state is properly updated
    setValue('email', email, { shouldValidate: true })
    setValue('password', password, { shouldValidate: true })
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      {/* Fond décoratif */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 bg-accent/8 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" className="font-syne text-2xl font-extrabold bg-gradient-to-r from-accent to-indigo-400 bg-clip-text text-transparent">
            SkillBridge
          </Link>
          <h1 className="font-syne text-2xl font-bold mt-4 text-white">Connexion</h1>
          <p className="text-muted text-sm mt-1">Bienvenue de retour !</p>
        </div>

        {/* Card */}
        <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* Email */}
            <div>
              <label className="block text-sm text-muted mb-1.5">Email</label>
              <input
                type="email"
                placeholder="vous@exemple.com"
                {...register('email')}
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white placeholder-muted outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all"
              />
              {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm text-muted mb-1.5">Mot de passe</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password')}
                  className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder-muted outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all"
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password.message}</p>}
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading}
              className="w-full bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50">
              {loading ? <><Loader2 size={16} className="animate-spin" /> Connexion...</> : 'Se connecter'}
            </button>
          </form>

          {/* Compte test */}
          <div className="mt-5 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-xs text-muted text-center mb-2">Comptes de test :</p>
            <div className="grid grid-cols-2 gap-2 text-xs text-center">
              <button
                type="button"
                className="text-muted hover:text-accent transition-colors"
                onClick={() => fillTestAccount('ahmed@startup.tn', 'Test1234!')}
              >
                👤 Client : ahmed@startup.tn
              </button>
              <button
                type="button"
                className="text-muted hover:text-accent transition-colors"
                onClick={() => fillTestAccount('sami@dev.tn', 'Test1234!')}
              >
                💻 Freelance : sami@dev.tn
              </button>
            </div>
            <p className="text-xs text-muted text-center mt-1">Mot de passe : Test1234!</p>
          </div>
        </div>

        <p className="text-center text-sm text-muted mt-5">
          Pas de compte ?{' '}
          <Link href="/auth/register" className="text-accent hover:underline">S'inscrire gratuitement</Link>
        </p>
      </div>
    </div>
  )
}