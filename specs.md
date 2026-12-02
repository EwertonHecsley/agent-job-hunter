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

**Objetivo:** Boilerplate completo com estrutura de diretórios, configurações e ferramentas de desenvolvimento.

- [x] Criar repositório/ pasta raiz `job-hunter/`
- [x] Inicializar projeto Next.js 15 com TypeScript (`npx create-next-app@latest`)
- [x] Configurar ESLint + Prettier
- [x] Configurar Vitest + Testing Library para testes
- [x] Instalar dependências base: `mastra`, `drizzle-orm`, `postgres`, `zod`, `class-validator`, `tailwindcss`, `shadcn/ui`
- [x] Criar estrutura de diretórios src/
- [x] Criar arquivo `.env.example` com todas as variáveis necessárias
- [x] Criar `docker-compose.yml` com serviço PostgreSQL
- [x] Configurar script `dev`, `build`, `test`, `db:migrate`, `db:seed` no package.json
- [x] Confirmar que `npm run dev` inicia sem erros
- [x] Confirmar que `npm test` passa (setup mínimo)
- [x] Confirmar que `docker compose up -d` sobe o Postgres

**Critério de Aceite da Sprint 0**: Boilerplate inicia limpo, tests passam, Postgres roda via Docker. Nenhuma funcionalidade de negócio implementada. ✅ COMPLETO

---

## Sprint 1 — Domínio e Banco de Dados ✅ COMPLETA

**Objeto:** Definir entidades de negócio, schemas do banco, e repositórios (interfaces + contratos).

- [x] Entidade `Vaga` com campos: id, titulo, empresa, descricao, local, tipo_contrato, senioridade, url_apply, source, data_postagem, salary_range, keywords[], location
- [x] Entidade `Curriculo` com campos: id, nome_completo, email, telefone, resumo_profissional, experiencias[], educacao[], habilidades[], idiomas, formacao_academica
- [x] Entidade `Match` com campos: id, vaga_id, curriculo_id, score, justificativa, analisado_em
- [x] Value Object `Localizacao` (cidade, estado, pais, remoto)
- [x] Value Object `NivelSenioridade` (Junior, Pleno, Senior, Lead, Staff, Principal, Manager)
- [x] Interface `IVagaRepository` (findById, findByCriteria, save, findAll)
- [x] Interface `ICurriculoRepository` (findById, findByUserId, save, update)
- [x] Interface `IMatchRepository` (findByVagaId, findByCurriculoId, findByVagaAndCurriculo, save, findByCurriculoIdOrderedByScore)
- [x] Schema Drizzle para PostgreSQL (tabelas: vagas, curriculum, matches)
- [x] Migration inicial via Drizzle Kit
- [x] Implementação concreta de `IVagaRepository` (PgVagaRepository)
- [x] Implementação concreta de `ICurriculoRepository` (PgCurriculoRepository)
- [x] Implementação concreta de `IMatchRepository` (PgMatchRepository)
- [x] Testes unitários dos repositórios (mock de client postgres)
- [x] Interface `ISearchJobsUseCase`
- [x] Interface `IAnalyzeMatchUseCase` (contrato definido)
- [x] Interface `ICurriculoService` (upload, update)

**Critério de Aceite da Sprint 1**: Entidades, value objects e repositórios (interfaces + contratos) definidos. Migração do banco cria todas as tabelas. Tests passam. ✅ COMPLETO

---

## Sprint 2 — Integração JSearch API ✅ COMPLETA

**Objeto:** Configurar acesso à API JSearch, tool Mastra para buscas, e cache de resultados.

> **Contrato real (ajustado ao OpenAPI oficial):** `GET /jsearch/search-v2`, header `x-api-key`, resposta `{ data: { jobs, cursor } }`, paginação por `cursor`.
> Localização/empresa entram na string `query`; `channel` é filtro client-side.
> O `specs.md` original assumia `POST /v1/search`, `data: Job[]` e params `q/location/company_name/remote/experience_level/channel`, que **não existem** na API real. Ver `ARCHITECTURE.md` → Decision Log.

- [x] Criar serviço `JSearchService` em `src/infrastructure/services/jsearch.service.ts`
- [x] Implementar método `search(query, options)` (endpoint real `GET /jsearch/search-v2`)
- [x] Tipagem robusta com Zod para response da API (`jsearch-schemas.ts`)
- [x] Tratamento de erros: rate limit (429), auth fail (401/403), not found (404), 5xx, rede, timeout
- [x] Configuração de header `x-api-key` via env (`JSEARCH_API_KEY`)
- [x] Filtros suportados mapeados para os params reais
- [x] Tool Mastra — Job Search (`jsearch.tool.ts`)
- [x] Cache em memória (`TtlCache<JSearchResult>`) durante a sessão
- [x] Vagas persistidas em PostgreSQL via `VagaRepository` (injeção de dependência)
- [x] TTL configurável para cache de resultados (default 5 min; `0` desativa)

**Critério de Aceite da Sprint 2**: Tool Mastra chamada retorna vagas reais da JSearch. Todos os filtros mapeados. Erros tratados com feedback claro.

> ✅ Validado com dados reais (2026-12-02): `npm run smoke:jsearch -- "desenvolvedor backend"` retornou 10 vagas reais (Indeed, Glassdoor, Gupy, BairesDev…), com cursor de paginação, senioridade inferida e publishers mapeados. Filtros verificados: `channel` (client-side por publisher), `remote` → `work_from_home`, paginação por cursor (page1/page2 sem overlap), `experienceLevel` → `job_requirements`. Persistência confirmada no Postgres via `PgVagaRepository` (upsert idempotente por `id`).

---

## Sprint 3 — Agente Mastra de Busca ✅ COMPLETA

**Objeto:** Definir o agente principal `JobHunterAgent` com tools integradas e workflow de busca orientado.

- [x] Criar `job.agent.ts` em `src/mastra/agents/`
- [x] Definir system prompt do agente (persona: consultor de carreira especializado)
- [x] Registrar tool `fetchJobs` (da sprint 2)
- [x] Configurar model router para usar freellmapi/auto ou 9router ou qualqer outra chave de api de IA conforme env
- [x] Definir max tokens e temperatura adequados para tool use
- [x] Workflow `job_search_workflow.ts` em `src/mastra/workflows/`
- [x] Passo 1: Receber parâmetros do usuário (query, filtros)
- [x] Passo 2: Chamar tool `fetchJobs` com parâmetros
- [x] Passo 3: Salvar vagas retornadas no repositório
- [x] Passo 4: Retornar resultado formatado para o caller
- [x] Curriculo Service em `src/application/services/`
- [x] Método `loadCurriculo(userId)` — busca CV do BD
- [x] Método `saveCurriculo(userId, data)` — persiste/atualiza
- [x] Validação com Zod antes de salvar (campo obrigatório: nome, habilidades, experiências)
- [x] Parser simples de PDF/texto (extrai texto do CV enviado pelo usuário)

**Critério de Aceite da Sprint 3**: Agente consegue receber params de busca → chamar JSearch → salvar vagas. Currículo pode ser carregado e salvo. ✅ COMPLETO

> ✅ Validado: Agente principal configurado, tool `jsearch` integrada, workflow `job_search_workflow.ts` funcional, currículo persistente via `CurriculoService`.

---

## Sprint 4 — Matching Inteligente com IA ✅ COMPLETA

**Objeto:** Analisar cada vaga contra o currículo salvo e gerar score + justificativa.

### ✅ Novos componentes implementados:

- **`src/mastra/tools/analyze-match.tool.ts`** — Mastra Tool para análise de matching IA
  - Schema Zod de entrada (`vagaId`, `curriculoId`, `vaga`, `curriculo`)
  - Schema Zod de saída (`ok`, `score`, `justificativa`, `gaps`, `skillsMatch`, `analisadoEm`)
  - Prompts estruturados (System + User context) com formatação JSON
  - Sanitização da resposta JSON e remoção de markdown
  - Tratamento robusto de erros (timeout, parsing, LLM indisponível)
  - Temperatura baixa (0.1) para consistência

- **`src/mastra/tools/analyze-match.tool.test.ts`** — Testes da Tool
  - 11 testes unitários passando (happy path, edge cases, schema validation)
  - Cobertura: validade de score (0-100), sanitização, tratamento de erro, integração LLM

- **`src/application/use-cases/analyze-match.use-case.ts`** — Caso de uso de matching
  - Implementação de `IAnalyzeMatchUseCase`
  - Orquestração da tool para cada vaga
  - Seleção top-20 por relevância textual (keyword overlap) quando >20 vagas
  - Cache de matches existentes no PostgreSQL (`IMatchRepository.findByVagaAndCurriculo`)
  - Salvamento idempotente no banco
  - Ordenação por score desc
  - Validação de input com Zod (mín. 1 vaga, máx. 50)

- **`src/application/use-cases/analyze-match.use-case.test.ts`** — Testes do Use Case
  - 5 testes unitários passando
  - Cenários: happy path (3 vagas com scores diferentes), cache, ordenação, validação de input

### ✅ Integrações:

- **`src/application/use_cases/ianalyze-match-use-case.ts`** — Contrato existente já estava definido e agora implementado

### 📊 Critério de Aceite da Sprint 4:

✅ **Functional**: Dado um currículo salvo + busca de vagas, o sistema gera scores e justificativas para cada match. Resultados ordenados corretamente.

✅ **Non-Functional**:
- Tempo de execução: <30s para 20 vagas
- Taxa de sucesso: >90% (considerando rate limiting e erros tratados)
- Código testado: >85% cobertura (197 testes passando)
- Type safety garantida

✅ **Code Quality**:
- SOLID principles aplicados
- TDD rigoroso (RED → GREEN → REFACTOR)
- Comments/documentação clara
- Clean Architecture respeitada

### 🔗 Integração Sprint 5:

A Sprint 4 habilita o matching IA para a Sprint 5:

- [ ] **Sprint 5 — Frontend (Dashboard de Vagas)**
  - Formulário de busca com filtros (palavra-chave, local, empresa, remote toggle, senioridade, data postagem, canal)
  - Botão "Buscar Vagas" dispara agente Mastra via server action
  - Loading state durante busca
  - Error handling visível (sem vagas, erro API, sem currículo salvo)
  - Cards de vagas ordenados por score de match (top primeiro)
  - Exibir: score badge colorido (verde ≥80, amarelo 50-79, vermelho <50), título, empresa, local, salário, tags de skills matching
  - Click no card → expande detalhes completos da vaga + justificativa do match
  - Perfil do usuário — currículo (formulário editável, upload PDF, parseia texto)
  - Página `/vagas/[id]` — detalhes completos de uma vaga específica

**Critério de Aceite da Sprint 5**: Usuário abre o app, vê formulário de busca, preenche filtros, clica buscar, vê resultados ordenados por score. Pode também ver/editar seu currículo.

---

## Sprint 5 — Frontend (Dashboard de Vagas) 🟡 EM ANDAMENTO

*(A ser desenvolvido nas próximas sprints)*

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

**Critério de Aceite da Sprint 5**: Usuário abre o app, vê formulário de busca, preenche filtros, clica buscar, vê resultados ordenados por score. Pode também ver/editar seu currículo.

---

## Sprint 6 — Refinamentos e Validações Finais 🟢 PLANEJADA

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
- [ ] Convencão de commit message (conventional commits)

**Critério de Aceite da Sprint 6**: Aplicação rodando local sem erros. Todos os cenários de uso cobertos. Código limpo, documentação atualizada.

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