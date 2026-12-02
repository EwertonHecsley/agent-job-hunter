import { z } from 'zod';
import { Vaga, type VagaProps } from '../../domain/entities/vaga';
import { serializeVaga } from '../tools/jsearch.tool';

/**
 * Serialização de `Vaga` para tráfego entre passos do workflow.
 *
 * Mastra persiste a saída dos passos como JSON; `Vaga` tem `Date` e getters,
 * então convertemos para um shape plano e reidratamos com `Vaga.create`.
 * Reusa `serializeVaga` da tool para manter um único formato canônico.
 */
export const serializedVagaSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  empresa: z.string(),
  descricao: z.string(),
  local: z.string(),
  tipoContrato: z.string(),
  senioridade: z.string(),
  urlApply: z.string(),
  source: z.string(),
  dataPostagem: z.string(),
  salaryRange: z.string().optional(),
  keywords: z.array(z.string()),
  location: z.string(),
});

export type SerializedVaga = z.infer<typeof serializedVagaSchema>;

export function serializeVagaForStep(vaga: Vaga): SerializedVaga {
  return serializeVaga(vaga);
}

export function deserializeVaga(s: SerializedVaga): Vaga {
  const props: VagaProps = {
    id: s.id,
    titulo: s.titulo,
    empresa: s.empresa,
    descricao: s.descricao,
    local: s.local,
    tipoContrato: s.tipoContrato,
    senioridade: s.senioridade,
    urlApply: s.urlApply,
    source: s.source,
    dataPostagem: new Date(s.dataPostagem),
    salaryRange: s.salaryRange,
    keywords: s.keywords,
    location: s.location,
  };
  return Vaga.create(props);
}
