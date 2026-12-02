import { z } from 'zod';
import { NivelSenioridade } from '../value-objects/nivel-senioridade';

/**
 * Vaga - Entidade de domínio (Aggregate Root).
 *
 * Sprint 1 — Domain Layer.
 *
 * Representa uma vaga de emprego capturada de uma fonte externa (JSearch, LinkedIn, etc.).
 * Imutável por design: alterações geram nova instância via factory methods.
 */
export const vagaZodSchema = z.object({
  id: z.string().min(1, 'ID é obrigatório'),
  titulo: z.string().min(1, 'Título é obrigatório'),
  empresa: z.string().min(1, 'Empresa é obrigatória'),
  descricao: z.string().min(1, 'Descrição é obrigatória'),
  local: z.string().min(1, 'Local é obrigatório'),
  tipoContrato: z.string().min(1, 'Tipo de contrato é obrigatório'),
  senioridade: z.string().min(1, 'Senioridade é obrigatória'),
  urlApply: z.string().url('URL de aplicação inválida'),
  source: z.string().min(1, 'Source é obrigatório'),
  dataPostagem: z.date(),
  salaryRange: z.string().optional(),
  keywords: z.array(z.string()).default([]),
  location: z.string().min(1, 'Location é obrigatório'),
});

export type VagaProps = z.infer<typeof vagaZodSchema>;

export class Vaga {
  private readonly props: VagaProps;

  private constructor(props: VagaProps) {
    this.props = props;
  }

  /**
   * Cria uma Vaga validada.
   */
  static create(props: VagaProps): Vaga {
    const validated = vagaZodSchema.parse(props);
    // Valida senioridade via Value Object
    NivelSenioridade.create(validated.senioridade);
    return new Vaga(validated);
  }

  // Getters imutáveis
  get id(): string {
    return this.props.id;
  }
  get titulo(): string {
    return this.props.titulo;
  }
  get empresa(): string {
    return this.props.empresa;
  }
  get descricao(): string {
    return this.props.descricao;
  }
  get local(): string {
    return this.props.local;
  }
  get tipoContrato(): string {
    return this.props.tipoContrato;
  }
  get senioridade(): string {
    return this.props.senioridade;
  }
  get urlApply(): string {
    return this.props.urlApply;
  }
  get source(): string {
    return this.props.source;
  }
  get dataPostagem(): Date {
    return this.props.dataPostagem;
  }
  get salaryRange(): string | undefined {
    return this.props.salaryRange;
  }
  get keywords(): string[] {
    return [...this.props.keywords];
  }
  get location(): string {
    return this.props.location;
  }

  /**
   * Retorna o nível de senioridade como Value Object.
   */
  get senioridadeVO(): NivelSenioridade {
    return NivelSenioridade.create(this.props.senioridade);
  }

  /**
   * Serializa para objeto plano (para persistência).
   */
  toPlain(): VagaProps {
    return { ...this.props, keywords: [...this.props.keywords] };
  }
}
