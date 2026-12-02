import { z } from 'zod';

/**
 * Localizacao - Value Object para representar a localização de uma vaga ou currículo.
 *
 * Sprint 1 — Domain/Value Objects:
 * - Validação de campos obrigatórios (cidade, estado, pais, remoto)
 * - Enum de tipos de localização (ON_SITE, REMOTE, HYBRID)
 *
 * Validador Zod para uso em infraestrutura e use cases.
 */
export const localizacaoZodSchema = z.object({
  cidade: z.string().min(1, 'Cidade é obrigatória'),
  estado: z.string().min(1, 'Estado é obrigatório'),
  pais: z.string().default('BR'),
  remoto: z.boolean().default(false),
  tipo: z.enum(['ON_SITE', 'REMOTE', 'HYBRID']).default('ON_SITE'),
});

export type LocalizacaoInput = z.input<typeof localizacaoZodSchema>;
export type LocalizacaoProps = z.output<typeof localizacaoZodSchema>;
export type TipoLocalizacao = LocalizacaoProps['tipo'];

/**
 * Construtor e validador manual (sem dependência de Zod para casos avançados).
 */
export class Localizacao {
  public readonly cidade: string;
  public readonly estado: string;
  public readonly pais: string;
  public readonly remoto: boolean;
  public readonly tipo: TipoLocalizacao;

  private constructor(data: LocalizacaoProps) {
    this.cidade = data.cidade;
    this.estado = data.estado;
    this.pais = data.pais;
    this.remoto = data.remoto;
    this.tipo = data.tipo;
  }

  /**
   * Cria uma nova Localizacao com validação.
   */
  static create(data: LocalizacaoInput): Localizacao {
    const parsed = localizacaoZodSchema.parse(data);
    return new Localizacao(parsed);
  }

  /**
   * Parse seguro de objeto desconhecido.
   */
  static safeParse(data: unknown): Localizacao | null {
    try {
      return Localizacao.create(localizacaoZodSchema.parse(data));
    } catch {
      return null;
    }
  }

  /**
   * Formata para string (ex: "São Paulo, SP, BR (remoto)")
   */
  toString(): string {
    const locStr = `${this.cidade}, ${this.pais}`;
    return this.remoto ? `${locStr} (remoto)` : locStr;
  }

  /**
   * Formata para URL (ex: "São Paulo, SP")
   */
  toUrlParam(): string {
    return `${this.cidade},${this.estado}`;
  }

  /**
   * Verifica se é remoto ou híbrido.
   */
  isRemote(): boolean {
    return this.remoto || this.tipo === 'REMOTE';
  }
}
