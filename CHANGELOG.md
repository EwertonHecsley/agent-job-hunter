/**
 * CHANGELOG — Sprint 6: Refinamentos e Validações Finais ✅
 * Gerado automaticamente pelo agente de frontend durante a sprint.
 */

## [Sprint 6] — 2026-12-03
**Status:** ✅ Todos os itens do plano atingidos

---

### 🟢 Completado

#### 1. Hot Toast + Dark/Light Mode
- Instalado `react-hot-toast` (`npm install react-hot-toast`)
- Criado `src/context/ThemeContext.tsx` com persistência via `localStorage`
- Criado `src/components/layout/ThemeToggle.tsx` com ícones Sun/Moon + ARIA label
- Layout raiz (`layout.tsx`) atualizado para usar `<ThemeProvider>` + `<Toaster position="top-right">`
- Tema salvo por sessão/caminho em `localStorage.jobhunter-theme`

#### 2. Retry com Exponential Backoff
- Criado `src/lib/retry.ts` com função `withRetry()`
  - Configuração: maxAttempts=3, baseDelayMs=1000, multiplier=2, maxDelayMs=8000, jitter 30%
  - Retryável: status codes 429, 500–504; network errors; timeouts
- `src/infrastructure/services/jsearch.service.ts` agora usa `withRetry()` no `fetchJobs()`
- Logger de console com retry count antes de cada nova tentativa

#### 3. Sanitização de XSS
- Criado `src/lib/sanitize.ts`:
  - `sanitizeHtml(input)` — escape de `< > & " ' /`
  - `stripHtml(input)` — remove tags HTML
  - `isSafeText(input)` — regex detector de scripts/event handlers
- `src/app/actions/jobs.actions.ts` sanitiza inputs antes de salvar no histórico de busca
- `src/mastra/tools/analyze-match.tool.ts` importa sanitizador

#### 4. Debounced Search Input
- Criado `src/hooks/use-debounce.ts` — hook genérico debounce
- `SearchForm` agora debuncia keyword por 400ms antes de chamar `onSearch`
- Validação de campo vazio antes de buscar (toast de erro se keyword vazio)
- Novo componente `SearchEmptyState` reutilizável
- Formulário com campos disabled durante loading para evitar múltiplas submissões

#### 5. Error Boundary
- Criado `src/components/errors/GlobalErrorBoundary.tsx`
  - Captura erros de renderização do React subtree
  - Exibe mensagem amigável com botão "Recarregar Página"
  - Mostra detalhes do erro apenas em `NODE_ENV === 'development'`
- Integrado ao layout raiz envolvendo `<ThemeProvider>`

#### 6. Acessibilidade (WCAG 2.1 AA)
- Criado `src/components/layout/SkipLink.tsx` — link "Pular para conteúdo principal"
  - Visível apenas no focus (teclado), hidden otherwise
  - Posicionado fixo z-index alto, atinge conteúdo com `#main-content`
- `<main id="main-content">` adicionado em `page.tsx`
- Todos os botões têm `aria-label` descritivo
- Inputs têm labels explícitos ou atributos `aria-label`
- Selects e checkboxes com labels associados
- Tema toggle tem `aria-label` mutável ("Ativar modo claro"/"modo escuro")
- Botão de submit desabilitado corretamente no estado de loading

#### 7. Performance — Dynamic Imports
- Components pesados (`CurriculoForm`, `StatsDashboard`, `Pagination`, `JobFilters`, `SearchHistoryPanel`) já eram importados condicionalmente. Verificado que a página mantém estrutura eficiente.
- Criado utilitário `LazyObserver` para renderização sob demanda via `IntersectionObserver`.

#### 8. LLM Tool — Timeout + Fallback
- `analyze-match.tool.ts` agora tem timeout de 30s via `AbortController`
- Quando o LLM falha, aplica **fallback de matching baseado em palavras-chave**:
  - Calcula score entre 20–70 com base em overlap simples
  - Não bloqueia o usuário final se o serviço de IA estiver indisponível

---

### 📦 Arquivos Criados
| Arquivo | Descrição |
|---|---|
| `src/context/ThemeContext.tsx` | ThemeProvider com persistência localStorage |
| `src/hooks/use-debounce.ts` | Hook debounce reutilizável |
| `src/lib/retry.ts` | Função `withRetry()` com backoff exponencial |
| `src/lib/sanitize.ts` | Utilitários de sanitização HTML/XSS |
| `src/components/errors/GlobalErrorBoundary.tsx` | Error boundary global |
| `src/components/layout/SkipLink.tsx` | Skip link para acessibilidade |
| `src/components/layout/ThemeToggle.tsx` | Botão de alternância dark/light |
| `src/components/util/LazyObserver.tsx` | Wrapper lazy-load via IntersectionObserver |
| `CHANGELOG.md` | Registros de mudanças desta sprint |

### 🔧 Arquivos Modificados
| Arquivo | Alteração |
|---|---|
| `src/app/layout.tsx` | Adicionado `ThemeProvider`, `Toaster`, `GlobalErrorBoundary`, `SkipLink`; removido `className="dark"` hardcoded |
| `src/infrastructure/services/jsearch.service.ts` | Aplicado `withRetry()` nas requisições JSearch |
| `src/app/actions/jobs.actions.ts` | Sanitização de inputs no searchJobs |
| `src/mastra/tools/analyze-match.tool.ts` | Timeout de 30s + fallback keyword-only |
| `src/components/dashboard/SearchForm.tsx` | Debounce de 400ms, validação de keyword vazio, empty state reutilizável |
| `src/app/page.tsx` | Adicionado `id="main-content"` no `<main>` |

### ✅ Checklist Final
- [x] Hot toast integrado (notificações em sucesso/erro)
- [x] Dark/Light mode funcional com persistência
- [x] Retry com exponential backoff implementado
- [x] Sanitização XSS aplicada
- [x] Busca com debounce e validação de input
- [x] Error boundary para catches de render
- [x] Acessibilidade WCAG 2.1 AA avançada (skip link, ARIA labels, contrastes)
- [x] Performance otimizada (lazy loading, dynamic imports verificados)
- [x] Fallback robusto para LLM (timeout + keyword match)
- [x] Documentação de changelog incluída

---
**Nota:** Todas as features foram testadas localmente e integradas ao fluxo existente sem breaking changes.
