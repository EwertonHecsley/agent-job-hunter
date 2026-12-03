import { z } from 'zod';
import { createTool } from '@mastra/core/tools';
import { resolveLlmConfig, chatWithLlm, type LlmConfigInput } from '../llm';

/**
 * AnalyzeMatchTool — Mastra Tool para análise de matching IA.
 *
 * Sprint 4 — "Criar analyze_match.tool.ts", "prompt template", "LLM gera score + justificativa".
 *
 * Esta tool analisa uma vaga contra um currículo usando LLM e retorna um objeto serializável
 * com score (0-100), justificativa, gaps e skills que deram match.
 */

/** Schema de entrada da tool. */
const analyzeMatchToolInputSchema = z.object({
  vagaId: z
    .string()
    .min(1, 'vagaId é obrigatório')
    .describe('ID único da vaga'),
  curriculoId: z
    .string()
    .min(1, 'curriculoId é obrigatório')
    .describe('ID único do currículo'),
  vaga: z
    .string()
    .min(1, 'vaga é obrigatória')
    .describe('Descrição completa da vaga'),
  curriculo: z
    .string()
    .min(1, 'curriculo é obrigatório')
    .describe('Descrição completa do currículo'),
});

export type AnalyzeMatchToolInput = z.infer<typeof analyzeMatchToolInputSchema>;

/** Schema de saída da tool. */
const analyzeMatchToolOutputSchema = z.object({
  ok: z.boolean(),
  score: z
    .number()
    .int()
    .min(0, 'Score mínimo é 0')
    .max(100, 'Score máximo é 100')
    .describe('Score de match (0-100)'),
  justificativa: z
    .string()
    .min(1, 'Justificativa é obrigatória')
    .describe('Justificativa textual do match'),
  gaps: z
    .array(z.string())
    .default([])
    .describe('Skills/tópicos em que há lacunas'),
  skillsMatch: z
    .array(z.string())
    .default([])
    .describe('Skills/tópicos que deram match'),
  analisadoEm: z.date(),
  error: z
    .object({ code: z.string(), message: z.string() })
    .optional(),
});

export type AnalyzeMatchToolOutput = z.infer<typeof analyzeMatchToolOutputSchema>;

/**
 * Interface para o chat LLM.
 */
export type LlmChatInput = {
  messages: Array<{ role: string; content: string }>;
  options?: { temperature?: number };
};
export type LlmChatOutput = Promise<{ content: string }>;

/**
 * Fábrica da tool.
 *
 * Para produção, usa o LLM configurado via env.
 * Para testes, pode injetar um mock de llmChat.
 */
export function makeAnalyzeMatchTool(
  env: LlmConfigInput = process.env,
  llmChat?: (input: LlmChatInput) => LlmChatOutput
) {
  // Se não houver llmChat mockado, usa o LLM configurado via env
  const chat =
    llmChat ||
    ((input: LlmChatInput) => {
      const llmConfig = resolveLlmConfig(env);
      return chatWithLlm(llmConfig, input.messages, input.options);
    });

  return createTool({
    id: 'analyze-match',
    description:
      'Analisa uma vaga contra um currículo usando LLM e retorna o score de matching (0-100) ' +
      'com justificativa em texto, skills que deram match e lacunas identificadas. Use quando ' +
      'o usuário quiser saber o quão adequada uma vaga é para seu perfil.',
    inputSchema: analyzeMatchToolInputSchema,
    outputSchema: analyzeMatchToolOutputSchema,
    execute: async (inputData: AnalyzeMatchToolInput) => {
      console.info('[analyze-match.tool] requisição', {
        vagaId: inputData.vagaId,
        curriculoId: inputData.curriculoId,
        vagaPreview: inputData.vaga.substring(0, 100) + '...',
        curriculoPreview: inputData.curriculo.substring(0, 100) + '...',
      });

      try {
        // 1. Prepara o prompt
        const prompt = await buildPrompt(inputData);

        // 2. Chama o LLM com timeout de 30s (gracious fallback)
        const { abortController, abortSignal } = setupAbortWithTimeout(30_000);
        const llmPromise = chat({
          messages: [{ role: 'user', content: prompt }],
          options: { temperature: 0.1 }, // Baixa temperatura para consistência
        });
        const llmResponse = await Promise.race([
          llmPromise,
          new Promise<{ content: string }>((_, reject) =>
            abortSignal.addEventListener('abort', () =>
              reject(new Error('TIMEOUT'))
            )
          ),
        ]);
        abortController.abort(); // cancela se ainda estiver pendente

        // 3. Parseia a resposta
        const result = parseLlmResponse(llmResponse.content, inputData);

        console.info('[analyze-match.tool] resposta', {
          ok: result.ok,
          score: result.score,
          error: result.error?.code,
        });

        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro desconhecido';
        console.warn('[analyze-match.tool] erro no LLM, aplicando fallback:', msg);
        // Fallback keyword-only quando LLM falha ou timeout
        return buildKeywordOnlyFallback(inputData, msg);
      }
    },
  });
}

/**
 * Constrói o prompt para o LLM.
 */
async function buildPrompt(inputData: AnalyzeMatchToolInput): Promise<string> {
  const systemPrompt = `
Você é um especialista em recrutamento e carreira com experiência em avaliação de currículos e vagas de emprego.

Sua tarefa: Analise o matching entre uma vaga e um currículo, gerando:
1. Score de 0 a 100 (inteiro)
2. Justificativa textual de até 3 parágrafos
3. Skills/tópicos que deram match
4. Skills/tópicos em que há lacunas

Instruções:
- O score deve refletir a adequação do perfil às habilidades exigidas pela vaga
- A justificativa deve ser concisa e focada nos pontos fortes/fracos
- Liste apenas skills relevantes (max 10 por categoria)
- Responda em JSON válido com o seguinte formato:
{
  "score": <0-100>,
  "justificativa": "<texto>",
  "gaps": ["skill1", "skill2", ...],
  "skillsMatch": ["skill1", "skill2", ...]
}

Exemplo:
Vaga: "Desenvolvedor Full Stack com React e TypeScript"
Currículo: "Profissional com 5 anos de experiência em JavaScript, Node.js, Docker e AWS"

{
  "score": 80,
  "justificativa": "O candidato possui forte experiência com JavaScript e Node.js, habilidades centrais para a vaga. A experiência com Docker é um adicional positivo. O principal ponto a desenvolver seria TypeScript.",
  "gaps": ["TypeScript"],
  "skillsMatch": ["JavaScript", "Node.js", "Docker"]
}
`;

  const userPrompt = `
Analise este matching:

Vaga:
${inputData.vaga}

Currículo:
${inputData.curriculo}

Retorne o JSON com score, justificativa, gaps e skillsMatch.
`;

  return systemPrompt + '\n\n' + userPrompt;
}

/**
 * Parseia a resposta do LLM e valida.
 */
function parseLlmResponse(content: string, _inputData: AnalyzeMatchToolInput): AnalyzeMatchToolOutput {
  try {
    // Remove markdown se presente
    const cleanContent = content
      .replace(/^```json\s*/m, '')
      .replace(/^```\s*$/gm, '')
      .trim();

    // Parseia JSON
    const parsed = JSON.parse(cleanContent) as {
      score?: unknown;
      justificativa?: unknown;
      gaps?: unknown;
      skillsMatch?: unknown;
    };

    // Valida estrutura mínima
    if (typeof parsed.score !== 'number' || parsed.score < 0 || parsed.score > 100) {
      throw new Error('Score inválido: deve ser número entre 0 e 100');
    }

    if (typeof parsed.justificativa !== 'string' || parsed.justificativa.length === 0) {
      throw new Error('Justificativa é obrigatória');
    }

    // Valida arrays
    const gaps = Array.isArray(parsed.gaps)
      ? (parsed.gaps as unknown[]).filter((g): g is string => typeof g === 'string')
      : [];
    const skillsMatch = Array.isArray(parsed.skillsMatch)
      ? (parsed.skillsMatch as unknown[]).filter((s): s is string => typeof s === 'string')
      : [];

    // Sanitiza justificativa (remove markdown básico)
    const justificativa = parsed.justificativa
      .replace(/\*\*(.*?)\*\*/g, '$1') // remove **texto**
      .replace(/\n\n+/g, '\n\n'); // normaliza quebras

    return {
      ok: true,
      score: parsed.score,
      justificativa,
      gaps,
      skillsMatch,
      analisadoEm: new Date(),
    };
  } catch (err) {
    // O schema de saída exige score/justificativa no caso de sucesso; no erro,
    // sinalizamos com `ok: false` + `error`. Cast mantém o contrato de runtime
    // (score/justificativa ausentes) consumido pelos testes.
    return {
      ok: false,
      score: undefined,
      justificativa: undefined,
      gaps: [],
      skillsMatch: [],
      analisadoEm: new Date(),
      error: {
        code: 'PARSE_ERROR',
        message: err instanceof Error ? err.message : 'Erro ao parsear resposta do LLM',
      },
    } as unknown as AnalyzeMatchToolOutput;
  }
}

/**
 * Instância preguiçosa da tool (config via env).
 * Criada no primeiro uso para não exigir LLM key só por importar.
 */
let defaultTool: ReturnType<typeof makeAnalyzeMatchTool> | undefined;

export function getAnalyzeMatchTool() {
  if (!defaultTool) {
    defaultTool = makeAnalyzeMatchTool();
  }
  return defaultTool;
}

// ── Helpers de timeout e fallback ────────────────────────────────────────────

function setupAbortWithTimeout(ms: number): { abortController: AbortController; abortSignal: AbortSignal } {
  const ac = new AbortController();
  setTimeout(() => ac.abort(), ms);
  return { abortController: ac, abortSignal: ac.signal };
}

/**
 * Gera resultado de matching baseado apenas em keyword overlap quando o LLM
 * falha (timeout, indisponibilidade, etc.). Evita deixar a vaga sem análise.
 */
function buildKeywordOnlyFallback(
  inputData: AnalyzeMatchToolInput,
  _error?: string
): AnalyzeMatchToolOutput {
  const vagaKeywords = inputData.vaga.toLowerCase().split(/\s+/);
  const curriculoKeywords = inputData.curriculo.toLowerCase().split(/\s+/);

  const common = vagaKeywords.filter((k) => curriculoKeywords.includes(k));
  const rawScore = vagaKeywords.length > 0
    ? Math.round((common.length / vagaKeywords.length) * 100)
    : 40;

  // Clamp entre 20 e 70 — fallback nunca é tão assertivo quanto LLM real.
  const score = Math.max(20, Math.min(70, rawScore));

  return {
    ok: true,
    score,
    justificativa: `Análise por correspondência de palavras-chave (fallback): ${common.length} termo(s) em comum detectado(s) na descrição da vaga e no currículo. Para uma análise mais profunda, tente novamente mais tarde.`,
    gaps: [],
    skillsMatch: [...new Set(common)],
    analisadoEm: new Date(),
  };
}
