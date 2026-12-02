import { z } from 'zod';

/**
 * Match - Entidade de domínio (Aggregate Root).
 *
 * Sprint 1 — Domain Layer.
 *
 * Representa a análise IA de uma vaga contra um currículo: score (0-100),
 * justificativa em texto, gaps e skills que deram match.
 */
export const matchZodSchema = z.object({
  id: z.string().min(1, 'ID é obrigatório'),
  vagaId: z.string().min(1, 'Vaga ID é obrigatório'),
  curriculoId: z.string().min(1, 'Currículo ID é obrigatório'),
  score: z
    .number()
    .int('Score deve ser inteiro')
    .min(0, 'Score mínimo é 0')
    .max(100, 'Score máximo é 100'),
  justificativa: z.string().min(1, 'Justificativa é obrigatória'),
  gaps: z.array(z.string()).default([]),
  skillsMatch: z.array(z.string()).default([]),
  analisadoEm: z.date().default(() => new Date()),
});

export type MatchProps = z.infer<typeof matchZodSchema>;

export class Match {
  private readonly props: MatchProps;

  private constructor(props: MatchProps) {
    this.props = props;
  }

  /**
   * Cria um Match validado.
   */
  static create(props: MatchProps): Match {
    const validated = matchZodSchema.parse(props);
    return new Match(validated);
  }

  get id(): string {
    return this.props.id;
  }
  get vagaId(): string {
    return this.props.vagaId;
  }
  get curriculoId(): string {
    return this.props.curriculoId;
  }
  get score(): number {
    return this.props.score;
  }
  get justificativa(): string {
    return this.props.justificativa;
  }
  get gaps(): string[] {
    return [...this.props.gaps];
  }
  get skillsMatch(): string[] {
    return [...this.props.skillsMatch];
  }
  get analisadoEm(): Date {
    return this.props.analisadoEm;
  }

  /**
   * Classificação do score (para badges de UI).
   * verde ≥80, amarelo 50-79, vermelho <50.
   */
  get classificacao(): 'verde' | 'amarelo' | 'vermelho' {
    if (this.props.score >= 80) return 'verde';
    if (this.props.score >= 50) return 'amarelo';
    return 'vermelho';
  }

  /**
   * Serializa para objeto plano (persistência).
   */
  toPlain(): MatchProps {
    return {
      ...this.props,
      gaps: this.gaps,
      skillsMatch: this.skillsMatch,
    };
  }
}
