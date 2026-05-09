'use client'
// app/payments/page.tsx

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CreditCard, DollarSign, Lock, CheckCircle, Clock, AlertCircle, Loader2, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import Navbar from '@/components/layout/Navbar'
import { useAuthStore } from '@/lib/store'
import { paymentService, jobService } from '@/services'
import type { Payment } from '@/types'

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending:  { label: 'En attente',  color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',  icon: Clock },
  held:     { label: 'En séquestre', color: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/20', icon: Lock },
  released: { label: 'Libéré',      color: 'text-accent bg-accent/10 border-accent/20',           icon: CheckCircle },
  refunded: { label: 'Remboursé',   color: 'text-muted bg-white/5 border-white/10',               icon: ArrowRight },
  disputed: { label: 'En litige',   color: 'text-red-400 bg-red-500/10 border-red-500/20',        icon: AlertCircle },
}

const METHOD_LABELS: Record<string, string> = {
  flouci:   '🏦 Flouci',
  virement: '🏛️ Virement',
  carte:    '💳 Carte',
}

export default function PaymentsPage() {
  const { user }    = useAuthStore()
  const router      = useRouter()
  const queryClient = useQueryClient()
  const [hydrated,     setHydrated]     = useState(false)
  const [showPayModal, setShowPayModal] = useState(false)
  const [selectedJob,  setSelectedJob]  = useState<number | null>(null)
  const [amount,       setAmount]       = useState('')
  const [method,       setMethod]       = useState<'flouci' | 'virement' | 'carte'>('flouci')

  useEffect(() => { setHydrated(true) }, [])

  useEffect(() => {
    if (!hydrated) return
    if (!user) router.replace('/auth/login')
  }, [hydrated, user, router])

  const { data: paymentsData, isLoading } = useQuery({
    queryKey: ['my-payments'],
    queryFn:  paymentService.getMine,
    enabled:  !!user,
  })

  const { data: myJobsData } = useQuery({
    queryKey: ['my-jobs'],
    queryFn:  jobService.getMyJobs,
    enabled:  !!user && user.role === 'client',
  })

  const createPayment = useMutation({
    mutationFn: paymentService.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-payments'] })
      toast.success('Paiement initié ! Fonds sécurisés en séquestre.')
      setShowPayModal(false)
      setSelectedJob(null)
      setAmount('')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || 'Erreur lors du paiement')
    },
  })

  const releasePayment = useMutation({
    mutationFn: paymentService.release,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-payments'] })
      toast.success('Paiement libéré vers le freelance !')
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.error || 'Erreur lors de la libération')
    },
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

  const payments = paymentsData?.results || []
  const inProgressJobs = (myJobsData?.results || []).filter(j => j.status === 'in_progress')

  // Stats
  const totalPaid     = payments.reduce((s, p) => s + parseFloat(p.amount), 0)
  const totalReleased = payments.filter(p => p.status === 'released').reduce((s, p) => s + parseFloat(p.freelance_amount), 0)
  const totalHeld     = payments.filter(p => p.status === 'held').reduce((s, p) => s + parseFloat(p.amount), 0)

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest uppercase text-accent mb-2">Paiements</p>
            <h1 className="font-syne text-3xl font-extrabold tracking-tight">Gestion des paiements</h1>
            <p className="text-muted mt-1">Système d'escrow sécurisé — Commission plateforme : 8%</p>
          </div>
          {user.role === 'client' && inProgressJobs.length > 0 && (
            <button onClick={() => setShowPayModal(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-accent to-emerald-400 text-bg font-semibold px-5 py-2.5 rounded-xl text-sm hover:opacity-90 transition-opacity">
              <CreditCard size={16} /> Effectuer un paiement
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {user.role === 'client' ? (
            <>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2 flex items-center gap-1.5"><DollarSign size={13} /> Total payé</div>
                <div className="font-syne text-2xl font-bold text-white">{totalPaid.toFixed(2)} <span className="text-sm font-normal text-muted">DT</span></div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2 flex items-center gap-1.5"><Lock size={13} /> En séquestre</div>
                <div className="font-syne text-2xl font-bold text-indigo-300">{totalHeld.toFixed(2)} <span className="text-sm font-normal text-muted">DT</span></div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2 flex items-center gap-1.5"><CheckCircle size={13} /> Libéré</div>
                <div className="font-syne text-2xl font-bold text-accent">{totalReleased.toFixed(2)} <span className="text-sm font-normal text-muted">DT</span></div>
              </div>
            </>
          ) : (
            <>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2">Total reçu</div>
                <div className="font-syne text-2xl font-bold text-accent">{totalReleased.toFixed(2)} <span className="text-sm font-normal text-muted">DT</span></div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2">En attente</div>
                <div className="font-syne text-2xl font-bold text-indigo-300">{totalHeld.toFixed(2)} <span className="text-sm font-normal text-muted">DT</span></div>
              </div>
              <div className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                <div className="text-muted text-xs mb-2">Transactions</div>
                <div className="font-syne text-2xl font-bold text-white">{payments.length}</div>
              </div>
            </>
          )}
        </div>

        {/* Comment ça marche */}
        <div className="bg-gradient-to-r from-indigo-500/10 to-accent/5 border border-indigo-500/20 rounded-2xl p-5 mb-8">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Lock size={15} className="text-accent" /> Comment fonctionne l'escrow ?
          </h3>
          <div className="grid sm:grid-cols-3 gap-4 text-xs text-muted">
            {[
              { step: '1', title: 'Client paie', desc: 'Les fonds sont bloqués sur la plateforme, sécurisés.' },
              { step: '2', title: 'Freelance travaille', desc: 'La mission démarre. Le freelance livre son travail.' },
              { step: '3', title: 'Libération', desc: 'Client valide la livraison → fonds libérés au freelance.' },
            ].map(s => (
              <div key={s.step} className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-accent/20 text-accent text-xs flex items-center justify-center font-bold flex-shrink-0">
                  {s.step}
                </div>
                <div>
                  <div className="font-semibold text-white mb-0.5">{s.title}</div>
                  <div>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Liste paiements */}
        <h2 className="font-syne font-bold text-lg mb-4">Historique des paiements</h2>

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-2xl skeleton" />)}
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-16 bg-white/[0.02] border border-white/[0.06] rounded-2xl text-muted">
            <CreditCard size={36} className="mx-auto mb-3 opacity-30" />
            <p className="font-semibold text-white">Aucun paiement encore</p>
            <p className="text-sm mt-1">
              {user.role === 'client'
                ? 'Acceptez une candidature et effectuez un paiement pour démarrer.'
                : 'Vos paiements apparaîtront ici une fois vos missions payées.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {payments.map((payment: Payment) => {
              const cfg = STATUS_CONFIG[payment.status]
              const Icon = cfg.icon
              return (
                <div key={payment.id} className="bg-white/[0.03] border border-white/[0.06] rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-white mb-1 truncate">{payment.job_title}</div>
                      <div className="text-xs text-muted space-y-0.5">
                        <div>Réf. : <span className="text-white/60 font-mono">{payment.reference.slice(0, 8)}...</span></div>
                        <div>
                          {user.role === 'client'
                            ? <>Freelance : <span className="text-white">{payment.freelance_name}</span></>
                            : <>Client : <span className="text-white">{payment.client_name}</span></>}
                        </div>
                        <div>Méthode : <span className="text-white">{METHOD_LABELS[payment.method] || payment.method}</span></div>
                      </div>
                    </div>

                    <div className="text-right flex-shrink-0">
                      <div className="font-syne text-xl font-bold text-white mb-1">
                        {user.role === 'freelance' ? payment.freelance_amount : payment.amount} DT
                      </div>
                      {user.role === 'client' && (
                        <div className="text-xs text-muted">
                          Commission : {payment.platform_fee} DT · Net : {payment.freelance_amount} DT
                        </div>
                      )}
                      <span className={`inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${cfg.color}`}>
                        <Icon size={11} /> {cfg.label}
                      </span>
                    </div>
                  </div>

                  {/* Action libérer */}
                  {payment.status === 'held' && user.role === 'client' && (
                    <div className="mt-4 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-4">
                      <p className="text-xs text-muted">
                        Avez-vous validé la livraison ? Libérez le paiement.
                      </p>
                      <button
                        onClick={() => releasePayment.mutate(payment.id)}
                        disabled={releasePayment.isPending}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent/10 border border-accent/30 text-accent text-xs font-semibold hover:bg-accent/20 transition-colors disabled:opacity-50">
                        {releasePayment.isPending
                          ? <Loader2 size={13} className="animate-spin" />
                          : <CheckCircle size={13} />}
                        Libérer le paiement
                      </button>
                    </div>
                  )}

                  {payment.released_at && (
                    <div className="mt-2 text-xs text-muted">
                      Libéré le : {new Date(payment.released_at).toLocaleDateString('fr-FR')}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* ─── Modal paiement ───────────────────────────────────── */}
      {showPayModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface border border-white/[0.08] rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-syne font-bold text-lg">Effectuer un paiement</h3>
              <button onClick={() => setShowPayModal(false)} className="text-muted hover:text-white text-xl">✕</button>
            </div>

            {/* Sélection mission */}
            <div className="mb-4">
              <label className="block text-sm text-muted mb-1.5">Mission en cours *</label>
              <select
                value={selectedJob || ''}
                onChange={e => setSelectedJob(Number(e.target.value))}
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all">
                <option value="">Sélectionnez une mission</option>
                {inProgressJobs.map(j => (
                  <option key={j.id} value={j.id}>{j.title} — {j.budget_display}</option>
                ))}
              </select>
            </div>

            {/* Montant */}
            <div className="mb-4">
              <label className="block text-sm text-muted mb-1.5">Montant (DT) *</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                placeholder="Ex: 800"
                className="w-full bg-white/[0.05] border border-white/[0.08] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-accent/50 transition-all"
              />
              {amount && (
                <div className="mt-2 text-xs text-muted space-y-0.5">
                  <div>Commission (8%) : <span className="text-amber-400">{(Number(amount) * 0.08).toFixed(2)} DT</span></div>
                  <div>Montant net freelance : <span className="text-accent font-semibold">{(Number(amount) * 0.92).toFixed(2)} DT</span></div>
                </div>
              )}
            </div>

            {/* Méthode */}
            <div className="mb-5">
              <label className="block text-sm text-muted mb-2">Méthode de paiement *</label>
              <div className="grid grid-cols-3 gap-2">
                {(['flouci', 'virement', 'carte'] as const).map(m => (
                  <button key={m} type="button"
                    onClick={() => setMethod(m)}
                    className={`py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      method === m
                        ? 'border-accent/50 bg-accent/10 text-accent'
                        : 'border-white/[0.08] text-muted hover:border-white/20'
                    }`}>
                    {METHOD_LABELS[m]}
                  </button>
                ))}
              </div>
            </div>

            {/* Sécurité */}
            <div className="bg-accent/5 border border-accent/15 rounded-xl p-3 mb-5 flex gap-2">
              <Lock size={14} className="text-accent flex-shrink-0 mt-0.5" />
              <p className="text-xs text-muted">
                Les fonds seront <span className="text-white">sécurisés en séquestre</span> et libérés uniquement après votre validation de la livraison.
              </p>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowPayModal(false)}
                className="flex-1 py-3 rounded-xl border border-white/[0.08] text-sm text-muted hover:text-white transition-colors">
                Annuler
              </button>
              <button
                disabled={!selectedJob || !amount || createPayment.isPending}
                onClick={() => {
                  if (!selectedJob || !amount) return
                  createPayment.mutate({ job: selectedJob, amount: Number(amount), method })
                }}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-accent to-emerald-400 text-bg text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity">
                {createPayment.isPending
                  ? <><Loader2 size={15} className="animate-spin" /> Traitement...</>
                  : <><CreditCard size={15} /> Payer maintenant</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}