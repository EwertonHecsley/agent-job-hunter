# Arquitetura — JobHunter

## Visão Geral

Aplicação fullstack monolítica (Next.js) com agente AI separado em módulo Mastra.
Banco PostgreSQL, camada de domínio independente da infraestrutura.

```
┌─────────────────────────────────────────────────────┐
│                 Next.js App Layer                    │
│  Pages (app/)  │  Server Actions  │  API Routes     │
└──────────────────┬──────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────┐
│              Application Layer                       │
│  Use Cases (searchJobs, analyzeMatch, saveCV)       │
│  Services (CurriculoService, SearchService)          │
└──────────────────┬──────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────┐
│                 Domain Layer                         │
│  Entities: Vaga, Curriculo, Match                    │
│  Value Objects: Localizacao, NivelSenioridade        │
│  Repos Interfaces: IVagaRepository, etc.             │
└──────────────────┬──────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────┐
│            Infrastructure Layer                      │
│  Repos concretos (PgVagaRepo, etc.)                  │
│  External services (JSearchService)                  │
│  LLM service (MastraAgentService)                    │
└──────────────────┬──────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────┐
│              External Dependencies                   │
│  PostgreSQL     │   JSearch API      │   LLM (any)   │
└─────────────────────────────────────────────────────┘
```

## Diagrama do Agente Mastra

```
┌─────────────────────────────────────────────────┐
│              JobHunterAgent                      │
│  System: Consultor de carreira especializado     │
│  Model: Configurável via env                     │
└──────────────┬──────────────────────────────────┘
               │
     ┌─────────┼─────────┐
     │         │         │
     ▼         ▼         ▼
┌────────┐ ┌────────┐ ┌──────────────┐
│fetchJobs│ │analyze│ │saveToDb      │
│(Tool)   │ │(Tool)  │ │(Tool)        │
└────┬────┘ └────┬───┘ └──────┬───────┘
     │           │             │
     ▼           ▼             ▼
  JSearch    LLM Call     PostgreSQL
  API        (match      (persist
             score)       results)
```

## Fluxo de Dados — Busca de Vagas

```
Usuário → [Formulário de Filtros]
              │
              ▼
         Server Action
              │
              ▼
     ┌─────────────────┐
     │ JobHunterAgent   │
     │  1.收到 filtros  │
     │  2. Chama tool   │
     │     fetchJobs()  │
     └────────┬────────┘
              │
              ▼
        JSearch API
              │
              ▼
         Array<Vaga>
              │
              ▼
     ┌─────────────────┐
     │ JobHunterAgent   │
     │  3. Carrega CV   │
     │  4. Chama tool   │
     │     analyzeMatch │
     └────────┬────────┘
              │
              ▼
          LLM Call
              │
              ▼
    Match[] com score + just.
              │
              ▼
         Server Action retorna
              │
              ▼
         Dashboard renderiza
```

## Hexagonal Ports & Adapters

```
╔═══════════════════════════════════════╗
║         DOMÍNIO (Ports)               ║
║                                       ║
║   IVagaRepository          ← port     ║
║   ICurriculoRepository     ← port     ║
║   IMatchRepository         ← port     ║
║   ISearchJobsUseCase       ← port     ║
║   IAnalyzeMatchUseCase     ← port     ║
╠═══════════════════════════════════════╣
║  INFRASTRUCTURE (Adapters)            ║
║                                       ║
║   PgVagaRepository      → IVagaRepo   ║
║   PgCurriculoRepo       → ICurriculo  ║
║   PgMatchRepository     → IMatchRepo  ║
║   JSearchService        → external    ║
║   MastraAgentService    → LLM layer   ║
╚═══════════════════════════════════════╝
```

## Decision Log

| Data | Decisão | Reasoning |
|------|---------|-----------|
| 2026-12-01 | Usar Mastra vs CrewAI | Mastra é TS-native, single-framework, melhor integração com Next.js; CrewAI é Python-first e mais pesado para orquestração simples |
| 2026-12-01 | JSearch vs SerpApi | JSearch tem custo menor por job ($0.25/1k vs $2.50/1k), free tier comparable, response mais estruturado |
| 2026-12-01 | PostgreSQL vs SQLite | Postgres rodando em Docker Compose é padrão do projeto, permite escalar se necessário; SQLite seria mais simples mas menos flexível |
| 2026-12-01 | Buscar sob demanda vs agendado | Usuário quer interface interativa, botão único, sem background jobs |
