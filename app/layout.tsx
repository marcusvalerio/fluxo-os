import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'FLUXO — seu espaço pessoal',
  description: 'Um sistema pessoal para organizar tarefas, projetos, agenda, metas, hábitos, estudos e academia.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
