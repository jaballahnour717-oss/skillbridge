'use client'
// app/providers.tsx
// Wrapper global : React Query + react-hot-toast

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Toaster } from 'react-hot-toast'

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime:            60 * 1000,
            retry:                1,
            refetchOnWindowFocus: false,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      {children}

      <Toaster
        position="top-right"
        reverseOrder={false}
        toastOptions={{
          duration: 4000,
          style: {
            background:   '#111827',
            color:        '#f0f4ff',
            border:       '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            fontSize:     '0.875rem',
            padding:      '12px 16px',
          },
          success: { iconTheme: { primary: '#00d4aa', secondary: '#111827' } },
          error:   { iconTheme: { primary: '#f87171', secondary: '#111827' } },
          loading: { iconTheme: { primary: '#6366f1', secondary: '#111827' } },
        }}
      />
    </QueryClientProvider>
  )
}