import { z } from 'zod';

/**
 * Curriculo - Entidade de domínio (Aggregate Root).
 *
 * Sprint 1 — Domain Layer.
 *
 * Representa o currículo do usuário, com experiências, educação, habilidades e idiomas.
 */
export const experienciaSchema = z.object({
  empresa: z.string().min(1),
  cargo: z.string().min(1),
  inicio: z.string().min(1),
  fim: z.string().optional(),
  descricao: z.string().optional(),
});

export const educacaoSchema = z.object({
  instituicao: z.string().min(1),
  curso: z.string().min(1),
  grau: z.string().min(1),
  inicio: z.string().optional(),
  fim: z.string().optional(),
});

export const idiomaSchema = z.object({
  idioma: z.string().min(1),
  nivel: z.string().min(1),
});

export const curriculoZodSchema = z.object({
  id: z.string().min(1, 'ID é obrigatório'),
  userId: z.string().min(1, 'User ID é obrigatório'),
  nomeCompleto: z.string().min(1, 'Nome completo é obrigatório'),
  email: z.string().email('Email inválido'),
  telefone: z.string().optional(),
  resumoProfissional: z.string().optional(),
  experiencias: z.array(experienciaSchema).default([]),
  educacao: z.array(educacaoSchema).default([]),
  habilidades: z.array(z.string()).default([]),
  idiomas: z.array(idiomaSchema).default([]),
  formacaoAcademica: z.string().optional(),
});

export type CurriculoProps = z.infer<typeof curriculoZodSchema>;
export type Experiencia = z.infer<typeof experienciaSchema>;
export type Educacao = z.infer<typeof educacaoSchema>;
export type Idioma = z.infer<typeof idiomaSchema>;

export class Curriculo {
  private readonly props: CurriculoProps;

  private constructor(props: CurriculoProps) {
    this.props = props;
  }

  /**
   * Cria um Curriculo validado.
   */
  static create(props: CurriculoProps): Curriculo {
    const validated = curriculoZodSchema.parse(props);
    return new Curriculo(validated);
  }

  get id(): string {
    return this.props.id;
  }
  get userId(): string {
    return this.props.userId;
  }
  get nomeCompleto(): string {
    return this.props.nomeCompleto;
  }
  get email(): string {
    return this.props.email;
  }
  get telefone(): string | undefined {
    return this.props.telefone;
  }
  get resumoProfissional(): string | undefined {
    return this.props.resumoProfissional;
  }
  get experiencias(): Experiencia[] {
    return this.props.experiencias.map((e) => ({ ...e }));
  }
  get educacao(): Educacao[] {
    return this.props.educacao.map((e) => ({ ...e }));
  }
  get habilidades(): string[] {
    return [...this.props.habilidades];
  }
  get idiomas(): Idioma[] {
    return this.props.idiomas.map((i) => ({ ...i }));
  }
  get formacaoAcademica(): string | undefined {
    return this.props.formacaoAcademica;
  }

  /**
   * Verifica se o currículo está "pronto para matching".
   * Regra: precisa de nome, ao menos 1 habilidade e ao menos 1 experiência.
   */
  isReadyForMatching(): boolean {
    return (
      this.props.nomeCompleto.trim().length > 0 &&
      this.props.habilidades.length > 0 &&
      this.props.experiencias.length > 0
    );
  }

  /**
   * Serializa para objeto plano (persistência).
   */
  toPlain(): CurriculoProps {
    return {
      ...this.props,
      experiencias: this.experiencias,
      educacao: this.educacao,
      habilidades: this.habilidades,
      idiomas: this.idiomas,
    };
  }
}
