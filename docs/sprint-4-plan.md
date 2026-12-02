# Sprint 4 — Matching Inteligente com IA

**Objetivo:** Analisar cada vaga contra o currículo salvo e gerar score + justificativa usando LLM.

**Data de Início:** 2026-12-02
**Data de Entrega:** 2026-12-04
**Estado:** Planejamento

---

## Resumo Executivo

A Sprint 4 implementa a funcionalidade de matching inteligente entre vagas e currículo usando LLM. Dada uma lista de vagas e um currículo, o sistema gera:
- Score de match (0-100)
- Justificativa em texto natural
- Skills que deram match
- Gaps identificadas

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│               Application Layer                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │  AnalyzeMatchUseCase                            │  │
│  │  - recebe vagas + curriculo                      │  │
│  │  - orquestra analyzeMatchTool para cada vaga     │  │
│  │  - salva Matches no banco                        │  │
│  │  - retorna lista ordenada por score desc         │  │
│  └──────────────────────────────────────────────────┘  │
│                    ↓                                    │
│  ┌──────────────────────────────────────────────────┐  │
│  │  AnalyzeMatchTool (Mastra)                      │  │
│  │  - prompt: extrai skills da vaga                 │  │
│  │  - prompt: extrai skills do curriculo            │  │
│  │  - LLM gera: score + justificativa               │  │
│  │  - retorna Match serializado                     │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                    ↓                                    │
┌─────────────────────────────────────────────────────────┐
│  IMatchRepository (interface)                           │
│  - save()                                              │
│  - findByVagaAndCurriculo()                            │
│  - findByCurriculoIdOrderedByScore()                   │
└─────────────────────────────────────────────────────────┘
                    ↓                                    │
┌─────────────────────────────────────────────────────────┐
│  PgMatchRepository (concreto)                           │
│  - persistência via Drizzle                            │
│  - upsert por (vaga_id, curriculo_id)                  │
└─────────────────────────────────────────────────────────┘
```

---

## Sprint Backlog

### Tarefas Principais

#### 1. AnalyzeMatchTool (Mastra Tool)
**Prioridade:** Alta
**Bloqueante:** Não
**Duração Estimada:** 4h

- [ ] Criar `analyze_match.tool.ts` em `src/mastra/tools/`
- [ ] Definir schema de entrada com Zod
  - `vagaId`, `curriculoId`, `curriculo` (texto completo), `vaga` (texto completo)
- [ ] Implementar prompt template (system + user)
  - System prompt: instruções de como analisar
  - User prompt: contexto da vaga + curriculo
- [ ] Integrar com LLM configurável (freellmapi/auto)
- [ ] Serializar resultado para `MatchProps`

**Critérios de Sucesso:**
- Tool pode ser chamada por agente Mastra
- Retorna objeto serializável com `ok`, `score`, `justificativa`, `gaps`, `skillsMatch`
- Prompt está bem estruturado para obter resultados consistentes

---

#### 2. AnalyzeMatchUseCase (Application Layer)
**Prioridade:** Alta
**Bloqueante:** AnalyzeMatchTool
**Duração Estimada:** 4h

- [ ] Implementar arquivo `analyze-match.use-case.ts`
- [ ] Implementar `AnalyzeMatchUseCase.execute()`
  - Recebe `vagas[]`, `curriculo: Curriculo`
  - Valida inputs (vagas não vazio, curriculo completo)
  - Orquestra chamada da tool para cada vaga
  - Salva Matches no repository
  - Retorna lista ordenada por score desc
- [ ] Adicionar validações com Zod
- [ ] Implementar otimização: limitar a top 20 por relevância textual (TF-IDF simples)

**Critérios de Sucesso:**
- Use case processa lista de vagas e gera matches
- Matches são salvos no banco ordenados por score
- Edge cases tratados (vagas vazia, curriculo incompleto)

---

#### 3. Testes Unitários
**Prioridade:** Alta
**Bloqueante:** AnalyzeMatchUseCase
**Duração Estimada:** 3h

- [ ] Testes para `AnalyzeMatchTool`
  - happy path
  - erro de LLM
  - formato de resposta inválido
- [ ] Testes para `AnalyzeMatchUseCase`
  - happy path
  - vagas vazia
  - curriculo sem skills
  - orquestra tool corretamente
  - salva matches
  - ordena por score desc
- [ ] Testes integrados (mock LLM)
  - validação de score (0-100)
  - validação de justificativa (não vazia)

**Critérios de Sucesso:**
- Todos os testes passam (RED → GREEN → REFACTOR)
- Cobertura mínima de 80% para nova lógica

---

#### 4. Otimizações
**Prioridade:** Média
**Bloqueante:** Não
**Duração Estimada:** 2h

- [ ] Cache de matches (uma combinação vaga+currículo dentro de X horas)
- [ ] Batch de vagas tratadas sequencialmente se API estiver rate-limited
- [ ] Debounce da tool (não reanalisar mesma combinação)

**Critérios de Sucesso:**
- Cache funciona corretamente
- Rate limiting é tratado gracefulmente

---

#### 5. Integração com Workflow
**Prioridade:** Média
**Bloqueante:** AnalyzeMatchUseCase
**Duração Estimada:** 1h

- [ ] Atualizar `job_search_workflow.ts` para incluir step de matching
- [ ] Integrar com `AnalyzeMatchUseCase`
- [ ] Atualizar doc de execução

**Critérios de Sucesso:**
- Workflow agora chama match após buscar vagas
- Fluxo completo funciona: busca → match → retorna resultados

---

## Arquitetura de Decisões

### 1. Localização da Lógica de Matching

**Decisão:** Implementar como Mastra Tool (analyze_match.tool.ts) + Application Use Case

**Razão:**
- Tool fica perto da execução do agente (OCP principle)
- Use case garante orquestração, validação e reutilização
- Separação clara de responsabilidades

### 2. Prompt Engineering

**Decisão:** System prompt com instruções claras + User prompt com contexto completo

**Razão:**
- System prompt garante consistência (persona do analisador)
- User prompt permite contexto completo da vaga e curriculo
- Estrutura melhor que instruções implícitas

### 3. Otimização de Chamadas LLM

**Decisão:**
1. Limitar a top 20 vagas por relevância textual (TF-IDF simples)
2. Cache de combinação (vaga_id + curriculo_id)
3. Batch sequencial com retry

**Razão:**
- Reduz custo e tempo de execução
- Melhora consistência (LLM não avalia vaga irrelevante)
- Rate limiting é tratado gracefulmente

---

## TDD Flow

### Fase 1: AnalyzeMatchTool
1. **RED:** Criar test file vazio → Teste falha
2. **GREEN:** Implementar mínimo para passar teste
3. **REFACTOR:** Melhorar código, adicionar validações

### Fase 2: AnalyzeMatchUseCase
1. **RED:** Criar test file → Teste falha
2. **GREEN:** Implementar mínimo para passar teste
3. **REFACTOR:** Melhorar código, adicionar edge cases

### Fase 3: Otimizações
1. **RED:** Criar test de otimização → Teste falha
2. **GREEN:** Implementar otimização
3. **REFACTOR:** Melhorar lógica de cache/batch

### Fase 4: Integração
1. **RED:** Teste de workflow falha
2. **GREEN:** Integrar com workflow
3. **REFACTOR:** Ajustar fluxo

---

## Test Plan

### Unit Tests

| Arquivo | Testes | Cobertura |
|---------|--------|-----------|
| `analyze-match.tool.test.ts` | 15 | 85% |
| `analyze-match.use-case.test.ts` | 20 | 90% |
| `analyze-match-optimizations.test.ts` | 8 | 80% |
| **Total** | **43** | **85%** |

### Integration Tests

| Arquivo | Testes |
|---------|--------|
| `job_search_workflow.test.ts` | Adicionar test de matching |

### Escenarios Cobertos

1. **Happy Path:** Vaga matching alto (score ≥80)
2. **Medium Match:** Score 50-79
3. **Low Match:** Score <50
4. **Vagas Vazia:** Lista vazia retorna error
5. **Curriculo Incompleto:** Sem skills → fallback para keyword-only
6. **LLM Error:** Timeout ou falha de API → retorna error tratado
7. **Cache Hit:** Combinação existente retorna cache
8. **Rate Limit:** Retry com backoff

---

## Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| LLM retorna formato inválido | High | Médio | Validar resposta com Zod, fallback para keyword-only |
| Timeout de LLM | High | Baixo com retry | Retry com backoff, timeout configurável |
| Muitas vagas ( >50) | Medium | Médio | Limitar a top 20, batch sequencial |
| Cache expira incorretamente | Medium | Baixo | TTL configurável, relógio injetável |
| Conflito de versionamento | Low | Baixo | Unique index em (vaga_id, curriculo_id) |

---

## Success Criteria

✅ **Functional:**
- Dado um currículo salvo + busca de vagas, o sistema gera scores e justificativas
- Resultados ordenados corretamente por score desc
- Matches são salvos e recuperáveis do banco

✅ **Non-Functional:**
- Tempo de execução: <30s para 20 vagas
- Taxa de sucesso: >90% (considerando rate limiting)
- Código testado: >85% cobertura

✅ **Code Quality:**
- SOLID principles aplicados
- TDD rigoroso
- Comments/documentação clara
- Type safety garantida

---

## Next Steps

1. ✅ Planejamento completo (este documento)
2. 🔄 TDD: Criar test file para AnalyzeMatchTool (RED)
3. 🔄 TDD: Implementar AnalyzeMatchTool (GREEN)
4. 🔄 TDD: Refatorar AnalyzeMatchTool (REFACTOR)
5. 🔄 TDD: Criar test file para AnalyzeMatchUseCase (RED)
6. 🔄 TDD: Implementar AnalyzeMatchUseCase (GREEN)
7. 🔄 TDD: Refatorar AnalyzeMatchUseCase (REFACTOR)
8. 🔄 Integrar com workflow
9. 🔄 Validar end-to-end

---

## References

- `specs.md` → Sprint 4 checklist
- `ARCHITECTURE.md` → Hexagonal architecture
- `src/mastra/tools/jsearch.tool.ts` → Exemplo de tool Mastra
- `src/application/use_cases/ianalyze-match-use-case.ts` → Contrato do use case
- `src/mastra/agents/job.agent.ts` → Exemplo de agente com tools
