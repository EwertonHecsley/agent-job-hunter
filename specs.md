# 🎯 JobHunter — Especificações do Projeto

Projeto local para busca de vagas de emprego via APIs públicas, com agente AI que faz matching inteligente entre o currículo do usuário e as vagas encontradas.

## Visão Geral

| Aspecto | Detalhe |
|---------|---------|
| **Tipo** | Aplicação fullstack local (Next.js + Mastra Agent) |
| **Stack principal** | TypeScript, Next.js 15, Mastra, PostgreSQL, Drizzle ORM |
| **Fonte de vagas** | JSearch API (agregador Google for Jobs → LinkedIn/Indeed/Glassdoor) |
| **LLM de matching** | Configurável via env (padrão: freellmapi/auto) |
| **Deploy** | Local apenas, Docker Compose para Postgres |
| **Arquitetura** | Clean Architecture / Hexagonal Ports & Adapters |

---

## Sprint 0 — Fundações do Projeto ✅ COMPLETA

**Objetivo:** Boilerplate completo com estrutura de diretórios, configurações e ferramentas de desenvolvimento. Nada funcional ainda — só o esqueleto pronto para codar.

### Checklist

- [x] Criar repositório/ pasta raiz `job-hunter/`
- [x] Inicializar projeto Next.js 15 com TypeScript (`npx create-next-app@latest`)
- [x] Configurar ESLint + Prettier
- [x] Configurar Vitest + Testing Library para testes
- [x] Instalar dependências base: `mastra`, `drizzle-orm`, `postgres`, `zod`, `class-validator`, `tailwindcss`, `shadcn/ui`
- [x] Criar estrutura de diretórios src/:
  ```
  src/
  ├── app/                 # Next.js pages (placeholder)
  ├── mastra/              # Mastra agents, tools, workflows
  │   ├── agents/
  │   ├── tools/
  │   └── workflows/
  ├── db/                  # Drizzle schema + migrations
  ├── domain/              # Entidades, Value Objects, interfaces de repositório
  └── infrastructure/      # Repositórios concretos, serviços externos
  ```
- [x] Criar arquivo `.env.example` com todas as variáveis necessárias
- [x] Criar `docker-compose.yml` com serviço PostgreSQL
- [x] Configurar script `dev`, `build`, `test`, `db:migrate`, `db:seed` no package.json
- [x] Confirmar que `npm run dev` inicia sem erros
- [x] Confirmar que `npm test` passa (setup mínimo)
- [x] Confirmar que `docker compose up -d` sobe o Postgres

### Critério de Aceite da Sprint 0
O boilerplate inicia limpo, tests passam, Postgres roda via Docker. Nenhuma funcionalidade de negócio implementada. ✅ COMPLETO

---

## Sprint 1 — Domínio e Banco de Dados ✅ COMPLETA

**Objeto:** Definir entidades de negócio, schemas do banco, e repositórios (interfaces + contratos).

### Checkist

#### Domain Layer
- [x] Entidade `Vaga` com campos: id, titulo, empresa, descricao, local, tipo_contrato, senioridade, url_apply, source, data_postagem, salary_range, keywords[], location
- [x] Entidade `Curriculo` com campos: id, nome_completo, email, telefone, resumo_profissional, experiencias[], educacao[], habilidades[], idiomas, formacao_academica
- [x] Entidade `Match` com campos: id, vaga_id, curriculo_id, score, justificativa, analisado_em
- [x] Value Object `Localizacao` (cidade, estado, pais, remoto)
- [x] Value Object `NivelSenioridade` (Junior, Pleno, Senior, Lead, Staff, Principal, Manager)
- [x] Interface `IVagaRepository` (findById, findByCriteria, save, findAll)
- [x] Interface `ICurriculoRepository` (findById, findByUserId, save, update)
- [x] Interface `IMatchRepository` (findByVagaId, save, findByCurriculoId)

#### Infrastructure Layer — DB
- [x] Schema Drizzle para PostgreSQL (tabelas: vagas, curriculum, matches)
- [x] Migration inicial via Drizzle Kit
- [x] Implementação concreta de `IVagaRepository`
- [x] Implementação concreta de `ICurriculoRepository`
- [x] Implementação concreta de `IMatchRepository`
- [x] Testes unitários dos repositórios (mock de client postgres)

#### Application Layer — Use Cases (contratos)
- [x] Interface `ISearchJobsUseCase`
- [x] Interface `IAnalyzeMatchUseCase`
- [x] Interface `ICurriculoService` (upload, update)

### Critério de Aceite da Sprint 1
Entidades, value objects e repositórios (interfaces + contratos) definidos. Migração do banco cria todas as tabelas. Tests passam. ✅ COMPLETO

---

## Sprint 2 — Integração JSearch API

**Objeto:** Configurar acesso à API JSearch, tool Mastra para buscas, e cache de resultados.

### Checklist

#### API Integration
- [ ] Criar serviço `JSearchService` em `src/infrastructure/services/jsearch.service.ts`
- [ ] Implementar método `search(query, options)` que chama endpoint `/v1/search`
- [ ] Tipagem robusta com Zod para response da API
- [ ] Tratamento de erros: rate limit (429), auth fail (401), not found (404)
- [ ] Configuração de headers (X-API-Key) via环境变量

#### Filtros Suportados
- [ ] Campo `q` — palavra-chave / título da vaga
- [ ] Campo `location` — cidade/estado
- [ ] Campo `remote` — boolean (remoto vs presencial)
- [ ] Campo `company_name` — nome da empresa
- [ ] Campo `experience_level` — nível de senioridade
- [ ] Campo `date_posted` — filtrar por dias (últimos 7, 30, etc.)
- [ ] Campo `country` — país (default 'BR')
- [ ] Campo `channel` — canal específico (linkedin, indeed, glassdoor, etc.)

#### Tool Mastra — Job Search
- [ ] Criar `jsearch.tool.ts` em `src/mastra/tools/`
- [ ] Definir schema de entrada com Zod (query string + filtros opcionais)
- [ ] Tool expõe função `fetchJobs(params): Promise<Vaga[]>`
- [ ] Tool loga requisição/resposta (observabilidade básica)

#### Cache/Armazenamento Temporário
- [ ] Lista de vagas buscadas salva em memória (Map<string, Vaga[]>) durante sessão
- [ ] Vagas persistidas em PostgreSQL via `VagaRepository` após retorno da API
- [ ] TTL simples para cache de resultados (explorar se necessário)

### Critério de Aceite da Sprint 2
Tool Mastra chamada retorna vagas reais da JSearch. Todos os filtros mapeados. Erros tratados com feedback claro.

---

## Sprint 3 — Agente Mastra de Busca

**Objeto:** Definir o agente principal `JobHunterAgent` com tools integradas e workflow de busca orientado.

### Checklist

#### Agente Core
- [ ] Criar `job.agent.ts` em `src/mastra/agents/`
- [ ] Definir system prompt do agente (persona: consultor de carreira especializado)
- [ ] Registrar tool `fetchJobs` (da sprint 2)
- [ ] Configurar model router para usar freellmapi/auto ou Claude conforme env
- [ ] Definir max tokens e temperatura adequados para tool use

#### Workflow de Busca
- [ ] Workflow `job_search_workflow.ts` em `src/mastra/workflows/`
- [ ] Passo 1: Receber parâmetros do usuário (query, filtros)
- [ ] Passo 2: Chamar tool `fetchJobs` com parâmetros
- [ ] Passo 3: Salvar vagas retornadas no repositório
- [ ] Passo 4: Retornar resultado formatado para o caller

#### Curriculo Service
- [ ] Serviço `CurriculoService` em `src/application/services/`
- [ ] Método `loadCurriculo(userId)` — busca CV do BD
- [ ] Método `saveCurriculo(userId, data)` — persiste/atualiza
- [ ] Validação com Zod antes de salvar (campo obrigatório: nome, habilidades, experiências)
- [ ] Parser simples de PDF/texto (extrai texto do CV enviado pelo usuário)

### Critério de Aceite da Sprint 3
Agente consegue receber params de busca → chamar JSearch → salvar vagas. Currículo pode ser carregado e salvo.

---

## Sprint 4 — Matching Inteligente com IA

**Objeto:** Analisar cada vaga contra o currículo salvo e gerar score + justificativa.

### Checklist

#### LLM Analysis Tool
- [ ] Criar `analyze_match.tool.ts` em `src/mastra/tools/`
- [ ] Prompt template: extrai skills-demandadas da descrição da vaga
- [ ] Prompt template: extrai skills-do-curriculo do usuário
- [ ] LLM gera: score (0-100), justificativa textual, gaps identificados, skills-miss-match
- [ ] Sistema usa configurable LLM provider (freellmapi/claude/openai)

#### Use Case — AnalyzeMatch
- [ ] Implementar `AnalyzeMatchUseCase` em `src/application/use_cases/`
- [ ] Input: lista de vagas + currículo
- [ ] Processa cada vaga em paralelo (Promise.all)
- [ ] Salva resultado como entidade `Match` no banco
- [ ] Retorna lista ordenada por score desc

#### Otimizações
- [ ] Limitar chamadas LLM: se >50 vagas,优先 top 20 por relevância textual (TF-IDF simples ou keyword overlap)
- [ ] Cache de matches: não reanalisar mesma combinação vaga+currículo dentro de X horas
- [ ] Batch de vagas tratadas sequencialmente se API estiver rate-limited

### Critério de Aceite da Sprint 4
Dado um currículo salvo + busca de vagas, o sistema gera scores e justificativas para cada match. Resultados ordenados corretamente.

---

## Sprint 5 — Frontend (Dashboard de Vagas)

**Objeto:** Interface visual completa com filtros, resultados ordenados e análise de cada vaga.

### Checklist

#### Página Principal — Busca de Vagas
- [ ] Form de busca com campos: palavra-chave (text), local (text), empresa (text), remote toggle, seniority (select), data postagem (select), canal (multiselect)
- [ ] Botão "Buscar Vagas" dispara agente Mastra via server action
- [ ] Loading state durante busca
- [ ] Error handling visível (sem vagas, erro API, sem currículo salvo)

#### Listagem de Resultados
- [ ] Cards de vagas ordenados por score de match (top primeiro)
- [ ] Exibir: score badge colorido (verde ≥80, amarelo 50-79, vermelho <50), título, empresa, local, salário (se disponível), tags de skills matching
- [ ] Click no card → expande detalhes completos da vaga + justificativa do match
- [ ] Filtro lateral: mostrar apenas >=50 score, apenas remoto, etc.
- [ ] Pagination ou infinite scroll

#### Perfil do Usuário — Currículo
- [ ] Página `/perfil` com formulário editável do currículo
- [ ] Campos: nome, email, telefone, resumo profissional, experiências (lista), educação (lista), habilidades (tags), idiomas
- [ ] Upload de PDF do currículo (parseia e preenche automaticamente)
- [ ] Save automático ou botão salvar
- [ ] Indicador visual: "Currículo pronto para matching" vs "Preencha seu currículo"

#### Páginas Extras
- [ ] Página `/vagas/[id]` — detalhes completos de uma vaga específica
- [ ] Histórico de buscas recentes (últimas 10)
- [ ] Dashboard com estatísticas: total de vagas encontradas, média de match, vagas por categoria

### Critério de Aceite da Sprint 5
Usuário abre o app, vê formulário de busca, preenche filtros, clica buscar, vê resultados ordenados por score. Pode também ver/editar seu currículo.

---

## Sprint 6 — Refinamentos e Validações Finais

**Objeto:** Ajustes finos, tratamento de edge cases, polish visual e docs finais.

### Checklist

#### Edge Cases & Robustez
- [ ] Tratar resposta vazia da JSearch (nenhuma vaga encontrada)
- [ ] Tratar rate limit do JSearch com retry/backoff
- [ ] Tratar currículo vazio (mostrar aviso, não quebrar)
- [ ] Tratar timeout de LLM (fallback para keyword-only matching)
- [ ] Sanitização de inputs (XSS protection nos campos de texto)

#### Performance
- [ ] Lazy loading das imagens/cards de vaga
- [ ] Debounce no campo de busca (palavra-chave)
- [ ] Virtualização da lista se >100 resultados
- [ ] Server-side pagination das vagas salvas

#### UX Polish
- [ ] Skeleton loaders durante buscas
- [ ] Toast notifications para ações (salvo, busquei, erro)
- [ ] Dark/light mode toggle
- [ ] Responsividade mobile completa
- [ ] Empty states ilustrados (sem vagas, sem currículo, etc.)

#### Documentação Final
- [ ] README.md atualizado com: o que é, como rodar, variáveis de ambiente
- [ ] Docs do JSearch API e limits conhecidos
- [ ] Guia de contribuição para próximos desenvolvedores
- [ ] Commit message conventions definidas (conventional commits)

### Critério de Aceite da Sprint 6
Aplicação rodando local sem erros. Todos os cenários de uso cobertos. Código limpo, documentação atualizada.

---

## Variáveis de Ambiente (`.env.example`)

```env
# Banco de dados
DATABASE_URL="postgresql://postgres:password@localhost:5432/jobhunter"

# JSearch API
JSEARCH_API_KEY=""          # Obter em https://www.openwebninja.com/api/jsearch

# LLM — Mastra Model Router
# Opções: freellmapi/auto, claude-sonnet-4, gpt-4o, etc.
MASTRA_MODEL_PROVIDER="freellmapi"
MASTRA_MODEL_NAME="auto"
FREELLMAPI_API_KEY=""       # Seu proxy FreeLLMAPI local

# Next.js
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Debug
DEBUG="mastra:*"            # logs verbosos do Mastra
```
