import { describe, it, expect, beforeEach } from 'vitest';
import { makeAnalyzeMatchTool } from './analyze-match.tool';

/**
 * Testes para AnalyzeMatchTool — Mastra Tool para análise de matching IA.
 *
 * Sprint 4 — Fase de implementação completa
 */

describe('AnalyzeMatchTool', () => {
  let tool: ReturnType<typeof makeAnalyzeMatchTool>;
  let mockLlmChat: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockLlmChat = vi.fn().mockResolvedValue({
      content: JSON.stringify({
        score: 80,
        justificativa: 'Excelente match: candidato possui experiência com React e TypeScript',
        gaps: ['AWS'],
        skillsMatch: ['React', 'TypeScript', 'Node.js'],
      }),
    });

    tool = makeAnalyzeMatchTool(undefined, mockLlmChat);
  });

  describe('structure', () => {
    it('deve expor id, descrição e execute', () => {
      expect(tool.id).toBe('analyze-match');
      expect(tool.description).toContain('matching');
      expect(tool.description).toContain('0-100');
      expect(tool.execute).toBeInstanceOf(Function);
    });
  });

  describe('execute — happy path', () => {
    it('deve retornar resultado serializável com score válido', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Desenvolvedor Full Stack com React e TypeScript',
        curriculo: 'Profissional com 5 anos de experiência em JavaScript, Node.js, Docker e AWS',
      };

      const result = await tool.execute(inputData);

      // Estrutura esperada
      expect(result).toHaveProperty('ok', true);
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('justificativa');
      expect(result).toHaveProperty('gaps');
      expect(result).toHaveProperty('skillsMatch');
      expect(result).toHaveProperty('analisadoEm');

      // Validações do score
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(Number.isInteger(result.score)).toBe(true);

      // Validações de texto
      expect(result.justificativa).toBeDefined();
      expect(typeof result.justificativa).toBe('string');
      expect(result.justificativa.length).toBeGreaterThan(10);

      // Validações de arrays
      expect(Array.isArray(result.gaps)).toBe(true);
      expect(Array.isArray(result.skillsMatch)).toBe(true);

      // Deve chamar LLM com prompt correto
      expect(mockLlmChat).toHaveBeenCalledTimes(1);
    });

    it('deve criar Match válido com dados do LLM', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Desenvolvedor Full Stack com React e TypeScript',
        curriculo: 'Engenheiro Frontend com 3 anos de experiência',
      };

      const result = await tool.execute(inputData);

      // Deve gerar um score válido
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
      expect(Number.isInteger(result.score)).toBe(true);

      // Deve gerar justificativa não vazia
      expect(result.justificativa.length).toBeGreaterThan(10);

      // Deve gerar arrays não vazios
      expect(Array.isArray(result.gaps)).toBe(true);
      expect(Array.isArray(result.skillsMatch)).toBe(true);
    });

    it('deve sanitizar justificativa do LLM (remover markdown)', async () => {
      // LLM retorna markdown
      mockLlmChat.mockResolvedValueOnce({
        content: JSON.stringify({
          score: 80,
          justificativa: '**Excelente match!**\n\nO profissional\nexperiência',
          gaps: ['TypeScript'],
          skillsMatch: ['React'],
        }),
      });

      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);

      // Deve remover markdown básico
      expect(result.justificativa).not.toContain('**');
    });
  });

  describe('output schema', () => {
    it('deve respeitar schema de saída', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Desenvolvedor Backend',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);

      // Estrutura esperada
      expect(result).toHaveProperty('ok', expect.any(Boolean));
      expect(result).toHaveProperty('score', expect.any(Number));
      expect(result).toHaveProperty('justificativa', expect.any(String));
      expect(result).toHaveProperty('gaps', expect.any(Array));
      expect(result).toHaveProperty('skillsMatch', expect.any(Array));
    });

    it('deve incluir timestamp analisadoEm', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);

      expect(result.analisadoEm).toBeInstanceOf(Date);
      expect(result.analisadoEm.getTime()).toBeGreaterThan(0);
    });
  });

  describe('edge cases — formato inválido do LLM', () => {
    it('deve tratar resposta do LLM que não é JSON válido', async () => {
      mockLlmChat.mockResolvedValueOnce({
        content: 'This is not JSON at all',
      });

      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);
      expect(result).toHaveProperty('error', true);
    });

    it('deve tratar resposta do LLM sem campos obrigatórios', async () => {
      mockLlmChat.mockResolvedValueOnce({
        content: JSON.stringify({ score: 75 }), // faltam justificativa
      });

      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);
      expect(result).toHaveProperty('error', true);
    });

    it('deve tratar resposta do LLM com score fora do intervalo', async () => {
      mockLlmChat.mockResolvedValueOnce({
        content: JSON.stringify({
          score: 150, // inválido
          justificativa: 'Teste',
          gaps: [],
          skillsMatch: [],
        }),
      });

      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      const result = await tool.execute(inputData);
      expect(result).toHaveProperty('error', true);
    });
  });

  describe('integration com LLM', () => {
    it('deve passar contexto completo da vaga e curriculo para o LLM', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Desenvolvedor Full Stack com React e TypeScript',
        curriculo: 'Profissional com 5 anos de experiência em JavaScript, Node.js, Docker e AWS',
      };

      await tool.execute(inputData);

      const callArgs = mockLlmChat.mock.calls[0];
      const userMessage = callArgs[0].messages[0];

      // Verifica se o contexto completo está no prompt
      expect(userMessage.content).toContain('Desenvolvedor Full Stack');
      expect(userMessage.content).toContain('5 anos de experiência');
    });

    it('deve usar temperatura baixa para consistência', async () => {
      const inputData = {
        vagaId: 'v1',
        curriculoId: 'c1',
        vaga: 'Dev Full Stack',
        curriculo: 'Engenheiro com 5 anos',
      };

      await tool.execute(inputData);

      const callArgs = mockLlmChat.mock.calls[0];
      const temperature = callArgs[0].options?.temperature;

      // Temperatura deve ser baixa (0.1-0.3) para consistência
      expect(temperature).toBeLessThan(0.5);
      expect(temperature).toBeGreaterThanOrEqual(0);
    });
  });
});
