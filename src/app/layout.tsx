export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>JobHunter - Encontre a vaga certa com IA</title>
        <meta name="description" content="Encontre oportunidades de trabalho com busca por inteligência artificial. Seu currículo em caractéres e receberemos as melhores sugestões." />
      </head>
      <body>{children}</body>
    </html>
  );
}