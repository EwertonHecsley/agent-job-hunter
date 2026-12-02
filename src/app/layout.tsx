import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'JobHunter - Encontre a vaga certa com IA',
  description:
    'Encontre oportunidades de trabalho com busca por inteligência artificial. Seu currículo é analisado e recebemos as melhores sugestões.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
