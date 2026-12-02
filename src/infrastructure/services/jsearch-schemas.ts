import { z } from 'zod';

/**
 * Schemas Zod para a resposta da JSearch API — contrato REAL (OpenAPI oficial).
 *
 * Fonte: https://openwebninja.s3.us-east-1.amazonaws.com/portal/openapi/jsearch.yaml
 * Endpoint: GET https://api.openwebninja.com/jsearch/search-v2
 *
 * IMPORTANTE: o formato real difere do que o specs.md assumia:
 *  - a resposta é `{ status, request_id, parameters, data: { jobs, cursor } }`
 *    (e NÃO `data: Job[]`);
 *  - a paginação é por `cursor`, não por `page`.
 *
 * Objetos usam `.passthrough()` para tolerar campos extras da API.
 */

export const applyOptionSchema = z
  .object({
    publisher: z.string().nullish(),
    apply_link: z.string().nullish(),
    is_direct: z.boolean().nullish(),
  })
  .passthrough();

export const jsearchJobSchema = z
  .object({
    // Sem `min(1)`: a API ocasionalmente manda registros incompletos, que devem
    // ser descartados no mapper sem invalidar a resposta inteira.
    job_id: z.string(),
    job_title: z.string(),
    employer_name: z.string().nullish(),
    employer_logo: z.string().nullish(),
    employer_website: z.string().nullish(),
    job_publisher: z.string().nullish(),
    job_employment_type: z.string().nullish(),
    job_employment_types: z.array(z.string()).nullish(),
    job_apply_link: z.string().nullish(),
    job_apply_is_direct: z.boolean().nullish(),
    apply_options: z.array(applyOptionSchema).nullish(),
    job_description: z.string().nullish(),
    job_is_remote: z.boolean().nullish(),
    job_posted_at: z.string().nullish(),
    job_posted_at_timestamp: z.number().nullish(),
    job_posted_at_datetime_utc: z.string().nullish(),
    job_location: z.string().nullish(),
    job_city: z.string().nullish(),
    job_state: z.string().nullish(),
    job_country: z.string().nullish(),
    job_min_salary: z.number().nullish(),
    job_max_salary: z.number().nullish(),
    job_salary_currency: z.string().nullish(),
    job_salary_period: z.string().nullish(),
    job_salary_string: z.string().nullish(),
    job_highlights: z
      .object({
        Qualifications: z.array(z.string()).nullish(),
        Responsibilities: z.array(z.string()).nullish(),
        Benefits: z.array(z.string()).nullish(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

export type JSearchJob = z.infer<typeof jsearchJobSchema>;

export const jsearchDataSchema = z
  .object({
    jobs: z.array(jsearchJobSchema).default([]),
    // `null` quando não há mais páginas.
    cursor: z.string().nullish(),
  })
  .passthrough();

export const jsearchResponseSchema = z
  .object({
    status: z.string().nullish(),
    request_id: z.string().nullish(),
    parameters: z.record(z.unknown()).nullish(),
    data: jsearchDataSchema,
  })
  .passthrough();

export type JSearchResponse = z.infer<typeof jsearchResponseSchema>;
