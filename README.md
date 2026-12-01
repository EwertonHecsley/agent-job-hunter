# 🎯 JobHunter

Buscador inteligente de vagas de emprego com agente AI que faz matching entre seu currículo e oportunidades disponíveis.

## O Que Este Projeto Faz

- Busca vagas em tempo real usando a API JSearch (agrega Google for Jobs → LinkedIn, Indeed, Glassdoor, ZipRecruiter)
- Salva seu currículo em PostgreSQL e usa um agente Mastra AI para analisar cada vaga
- Rankiza as vagas por score de adequação (0-100) com justificativa em texto natural
- Interface limpa com filtros por palavra-chave, local, empresa, remote, senioridade e data

## Tecnologias

| Camada | Tecnologia |
|--------|-----------|
| Agente AI | Mastra (TypeScript) |
| Backend/API | Next.js 15 App Router |
| Banco | PostgreSQL + Drizzle ORM |
| Frontend | React + shadcn/ui + Tailwind CSS |
| Testes | Vitest + Testing Library |
| Dev | Docker Compose, ESLint, Prettier |

## Como Rodar Local

```bash
# 1. Clonar e instalar
cd job-hunter
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# Editar .env com suas chaves (JSEARCH_API_KEY obrigatório)

# 3. Subir banco
docker compose up -d

# 4. Migrar banco
npm run db:migrate

# 5. Rodar desenvolvimento
npm run dev

# Acessar: http://localhost:3000
```

## Estrutura do Projeto

```
job-hunter/
├── specs.md              # Especificações completas por sprint (checklists)
├── agent.md              # Instruções para acompanhamento do agente
├── README.md             # Este arquivo
├── docker-compose.yml    # PostgreSQL em container
├── package.json
├── tsconfig.json
└── src/
    ├── app/                  # Next.js pages + layout
    ├── mastra/               # Agents, tools, workflows
    │   ├── agents/
    │   ├── tools/
    │   └── workflows/
    ├── db/                   # Schema Drizzle + migrations
    ├── domain/               # Entidades e value objects
    └── infrastructure/       # Repositórios concretos
```

## Variáveis de Ambiente

| Variável | Obrigatório | Descrição |
|----------|------------|-----------|
| `DATABASE_URL` | Sim | Connection string PostgreSQL |
| `JSEARCH_API_KEY` | Sim | Chave da API JSearch (grátis em openwebninja.com) |
| `MASTRA_MODEL_PROVIDER` | Não | Provedor de LLM (padrão: freellmapi) |
| `MASTRA_MODEL_NAME` | Não | Modelo (padrão: auto) |
| `FREELLMAPI_API_KEY` | Condicional | Se usar freeLLM API proxy |

## Roadmap

O projeto está dividido em **6 sprints**, documentadas em `specs.md`:

1. **Sprint 0** — Fundações do Projeto (boilerplate, estrutura)
2. **Sprint 1** — Domínio e Banco de Dados (entidades, schemas, repositórios)
3. **Sprint 2** — Integração JSearch API (busca de vagas, filtros)
4. **Sprint 3** — Agente Mastra de Busca (tool + workflow)
5. **Sprint 4** — Matching Inteligente com IA (score + justificativa)
6. **Sprint 5** — Frontend Dashboard (interface completa)
7. **Sprint 6** — Refinamentos e Validações finais

Para acompanhar o progresso detalhado de cada sprint, consulte `specs.md`.
Para instruções de execução do agente, consulte `agent.md`.

## Limitações Conhecidas

- JSearch grátis: 200 requisições/mês (suficiente para uso pessoal)
- LinkedIn, Indeed e Glassdoor não têm API pública própria — usadas via agregador JSearch
- Sem notificações automáticas (uso local, busca sob demanda)
- PDF parsing básico (extrai texto, não reconhece formatação complexa)
