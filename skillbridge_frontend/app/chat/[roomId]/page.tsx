'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Send,
  Loader2,
  Wifi,
  WifiOff,
  Bot,
} from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import { useAuthStore } from '@/lib/store' 

interface Message {
  type: 'text' | 'system' | 'ai'
  sender_id?: number
  sender_name?: string
  content: string
  created_at: string
  isAI?: boolean
}

async function getAIResponse(
  userMessage: string,
  userRole: string,
  history: Message[]
): Promise<string> {

  await new Promise((r) => setTimeout(r, 1200))

  const freelanceReplies = [
    "Bonjour ! Oui, je peux réaliser ce projet.",
    "Quel est votre délai pour cette mission ?",
    "Je suis disponible immédiatement.",
    "Le budget me semble correct.",
    "Pouvez-vous partager plus de détails techniques ?",
    "Je maîtrise React, Next.js et Django.",
    "Le projet peut être terminé en 5 jours.",
    "Oui, je peux commencer aujourd'hui.",
  ]

  const clientReplies = [
    "Parfait, merci pour votre retour.",
    "Le budget est de 1200 DT.",
    "Nous avons besoin d'une livraison rapide.",
    "Pouvez-vous envoyer des exemples de projets ?",
    "Le design est déjà prêt sur Figma.",
    "Nous cherchons quelqu'un de sérieux pour long terme.",
    "Le projet concerne une plateforme web.",
    "Très bien, cela me convient.",
  ]

  const replies =
    userRole === 'client'
      ? freelanceReplies
      : clientReplies

  const randomReply =
    replies[Math.floor(Math.random() * replies.length)]

  return randomReply
}
export default function ChatRoomPage() {
  const { roomId } = useParams()
  const router = useRouter()
  const { user } = useAuthStore()
  
  const [hydrated, setHydrated] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(true)
  const [aiMode, setAiMode] = useState(false)
  const [aiTyping, setAiTyping] = useState(false)
  
  const wsRef = useRef<WebSocket | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesRef = useRef<Message[]>([])

  useEffect(() => { messagesRef.current = messages }, [messages])
  useEffect(() => { setHydrated(true) }, [])

  useEffect(() => {
    if (!hydrated || !user || !roomId) return

    const WS_URL = process.env.NEXT_PUBLIC_CHAT_WS_URL || 'ws://localhost:8003'
    const ws = new WebSocket(`${WS_URL}/ws/chat/${roomId}/${user.id}`)
    wsRef.current = ws

    ws.onopen = () => { setIsConnected(true); setIsConnecting(false) }
    ws.onmessage = (e) => {
      try {
        const msg: Message = JSON.parse(e.data)
        setMessages(prev => [...prev, msg])
      } catch {}
    }
    ws.onclose = () => { setIsConnected(false); setIsConnecting(false) }
    ws.onerror = () => { setIsConnected(false); setIsConnecting(false) }

    return () => { ws.close(); wsRef.current = null }
  }, [hydrated, user, roomId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, aiTyping])

  const sendMessage = useCallback(async () => {
    const text = input.trim()
    if (!text) return
    setInput('')

    const userMsg: Message = {
      type: 'text',
      sender_id: user?.id,
      content: text,
      created_at: new Date().toISOString(),
      isAI: false,
    }

    if (aiMode) {
      setMessages(prev => [...prev, userMsg])
      setAiTyping(true)
      try {
        const aiText = await getAIResponse(text, user?.role || 'client', messagesRef.current)
        setMessages(prev => [...prev, {
          type: 'ai',
          content: aiText,
          created_at: new Date().toISOString(),
          isAI: true,
        }])
      } finally { setAiTyping(false) }
    } else {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'text', content: text }))
      }
    }
    inputRef.current?.focus()
  }, [input, aiMode, user])

  if (!hydrated || !user) return <div className="h-screen bg-bg flex items-center justify-center"><Loader2 className="animate-spin text-accent" /></div>

  const roomLabel = String(roomId).replace('job_', 'Mission #')

  return (
    <div className="flex flex-col h-screen bg-bg text-white">
      <Navbar />

      {/* Header avec Statut */}
      <div className="sticky top-0 z-40 border-b border-white/[0.06] bg-bg/95 backdrop-blur-xl px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="text-muted hover:text-white p-1">
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="font-syne font-bold truncate">{roomLabel}</div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                {isConnected ? <Wifi size={10} className="text-accent" /> : <WifiOff size={10} className="text-red-400" />}
                <span className={isConnected ? "text-accent" : "text-red-400"}>{isConnected ? 'EN LIGNE' : 'DÉCONNECTÉ'}</span>
              </div>
            </div>
          </div>
          <button onClick={() => setAiMode(!aiMode)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${aiMode ? 'bg-indigo-600 shadow-lg' : 'bg-white/5 text-muted'}`}>
            <Bot size={14} /> {aiMode ? 'ASSISTANT IA' : 'MODE HUMAIN'}
          </button>
        </div>
      </div>

      {/* Zone Messages */}
      <div className="flex-1 overflow-y-auto py-6">
        <div className="max-w-3xl mx-auto px-4 flex flex-col gap-4">
          {messages.length === 0 && !isConnecting && (
            <div className="text-center py-10 text-muted italic text-sm">
              Démarrez la conversation...
            </div>
          )}
          {messages.map((msg, i) => {
            const isOwn = msg.sender_id === user.id && !msg.isAI
            const isSystem = msg.type === 'system'

            if (isSystem) return (
              <div key={i} className="text-center text-[10px] text-muted uppercase tracking-widest py-2">
                {msg.content}
              </div>
            )

            return (
              <div key={i} className={`flex gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${isOwn ? 'bg-accent/20 text-accent' : 'bg-indigo-500/20 text-indigo-300'}`}>
                  {msg.isAI ? 'IA' : (isOwn ? user.first_name?.[0] : '?')}
                </div>
                <div className={`max-w-[75%] flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}>
                  <div className={`px-4 py-2.5 rounded-2xl text-sm ${isOwn ? 'bg-accent text-bg font-medium rounded-tr-none' : msg.isAI ? 'bg-indigo-500/20 border border-indigo-500/30 rounded-tl-none' : 'bg-white/[0.06] rounded-tl-none'}`}>
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-muted opacity-60">
                    {new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })}
          {aiTyping && <div className="text-indigo-400 text-xs flex items-center gap-2 animate-pulse"><Bot size={12}/> L'IA réfléchit...</div>}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Zone Saisie */}
      <div className="border-t border-white/[0.06] bg-bg px-4 py-4">
        <div className="max-w-3xl mx-auto flex gap-2">
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder={aiMode ? "Posez une question à l'IA..." : "Écrivez un message..."}
            className="flex-1 bg-white/[0.05] border border-white/[0.1] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent/50 transition-all"
          />
          <button onClick={sendMessage} disabled={!input.trim()}
            className="w-12 h-12 rounded-xl bg-accent text-bg flex items-center justify-center shadow-lg shadow-accent/20 hover:opacity-90 disabled:opacity-30">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}