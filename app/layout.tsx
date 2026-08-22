import type { Metadata } from 'next'
import './globals.css'
import './onboarding.css'
import './fluxo-v2.css'

export const metadata: Metadata = {
  title: 'fluxo',
  description: 'Seu espaço pessoal para organizar tarefas, projetos, agenda e progresso.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    title: 'fluxo',
    statusBarStyle: 'black-translucent',
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
