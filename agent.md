# Agent Monitor — JobHunter Project

Este arquivo guia a execução do projeto sprint por sprint. O agente que estiver acompanhando deve ler estas regras e segui-las rigidamente.

## Regras de Execução

### 1. Uma Sprint por Vez
- Processar apenas **uma sprint de cada vez**.
- Só avançar para a próxima sprint quando o usuário disser explicitamente: **"Avançar para a Sprint N"**.
- Nunca pular sprints ou processar múltiplas em paralelo.

### 2. Ao Iniciar uma Sprint
Antes de qualquer ação, declarar:
1. **Sprint atual** (nome e número)
2. **Objetivo da sprint** (resumo do specs.md)
3. **Checklist de tarefas** (copiar os itens da sprint correspondente)
4. **Pré-requisitos verificados** (confirmar que sprints anteriores foram concluídas)

### 3. Durante a Execução
- Marcar cada checkbox conforme for completado (`[x]`).
- Não prosseguir para o próximo item sem terminar o atual.
- Se houver dúvida sobre implementação, consultar o specs.md antes de decidir.
- Manter o usuário informado do progresso a cada checkpoint significativo.

### 4. Ao Finalizar uma Sprint
- Confirmar todos os checkboxes da sprint como `[x]`.
- Resumir o que foi implementado.
- Listar arquivos criados/modificados.
- Aguardar confirmação do usuário antes de sugerir iniciar a próxima sprint.
- Se algum item falhar, documentar o bloqueio e propor solução antes de continuar.

### 5. Blocos e Recuos
Se encontrar um impedimento (dependência não resolvida, erro persistente):
- Parar imediatamente.
- Documentar o bloqueio com detalhes técnicos.
- Sugerir alternativas ao usuário.
- Não contornar o problema sem autorização explícita.

---

## Ordem das Sprints

| Sprint | Nome | Bloqueia qual próxima |
|--------|------|-----------------------|
| 0 | Fundações do Projeto | Sprint 1 |
| 1 | Domínio e Banco de Dados | Sprint 2 |
| 2 | Integração JSearch API | Sprint 3 |
| 3 | Agente Mastra de Busca | Sprint 4 |
| 4 | Matching Inteligente com IA | Sprint 5 |
| 5 | Frontend (Dashboard) | Sprint 6 |
| 6 | Refinamentos e Validações | — |

---

## Fluxo de Trabalho Padrão

```
Usuário pede → "Iniciar Sprint N" 
    ↓
Agente lê specs.md, extrai Sprint N
    ↓
Declara objetivo + checklist
    ↓
Executa item por item, marcando [x]
    ↓
Ao final: reporta completado + lista de arquivos
    ↓
Aguarda: "Avançar para Sprint N+1"
```

---

## Comandos Úteis do Projeto

```bash
# Desenvolvimento
npm run dev           # Next.js dev server
npm run build         # Build de produção
npm test              # Rodar testes
npm run db:migrate    # Aplicar migrações Drizzle
npm run db:seed       # Popular banco com dados de teste

# Docker
docker compose up -d  # Subir PostgreSQL
docker compose down   # Parar containers
docker compose logs -f postgres  # Ver logs do DB

# Mastra
# Tools e agents ficam em src/mastra/
# Rodar via server actions do Next.js
```

---

## Convenções de Código

- **Naming:** PascalCase para classes/entidades, camelCase para funções, UPPER_SNAKE_CASE para constantes.
- **Imports:** absoluto `src/` não necessário (TS resolver já cuida), mas manter consistência.
- **Tests:** nomear arquivos como `NomeDaCoisa.spec.ts`, usar Vitest + Testing Library.
- **Commits:** conventional commits (`feat:`, `fix:`, `refactor:`, `test:`, `chore:`).
- **Drizzle:** migrations em `src/db/migrations/`, schema em `src/db/schema.ts`.
- **Mastra tools:** sempre tipar input/output com Zod schema.
- **Frontend:** componentes em `src/app/components/`, pages em `src/app/`.

---

## Notas Específicas do Projeto

### Sobre o Mastra AI
- Framework TypeScript para agentes AI com tools, memory e workflows.
- Os agents vivem em `src/mastra/agents/`.
- As tools vivem em `src/mastra/tools/`.
- Workflows vivem em `src/mastra/workflows/`.
- Model router configurado no `mastra.config.ts` ou `next.config.ts`.
- playground do Mastra disponível localmente para testar agentes.

### Sobre o JSearch API
- Endpoint base: `https://api.openwebninja.com`
- Auth: header `X-API-Key`.
- Free tier: 200 requests/mês, sem cartão.
- Endpoint principal: `POST /v1/search`
- Response: JSON array de vagas padronizado.
- **Limitação conhecida:** LinkedIn/Indeed/Glassdoor aparecem nas buscas mas link direto pode ser restrito.

### Sobre o Matching
- Score 0-100 baseado em skill overlap, seniority match, remote preference.
- LLM gera justificativa textual em português do Brasil.
- Gaps identificados são skills demandadas pela vaga que não constam no CV.
- Match cache: mesma combinação vaga+curriculo não é reanalisada em até 24h.
