'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Upload, Save, CheckCircle, AlertCircle } from 'lucide-react';

export interface Experiencia {
  titulo: string;
  empresa: string;
  data_inicio: string;
  data_fim?: string;
  descricao?: string;
}

export interface Educacao {
  curso: string;
  instituicao: string;
  ano_conclusao: string;
  tipo?: string;
}

export interface Idioma {
  idioma: string;
  fluencia: string;
}

export interface CurriculoData {
  nome_completo: string;
  email: string;
  telefone: string;
  resumo_profissional: string;
  experiencias: Experiencia[];
  educacao: Educacao[];
  habilidades: string[];
  idiomas: Idioma[];
}

interface CurriculoFormProps {
  onSubmit: (data: CurriculoData) => Promise<void>;
  isSubmitting?: boolean;
  initialData?: CurriculoData;
}

export function CurriculoForm({ onSubmit, isSubmitting = false, initialData }: CurriculoFormProps) {
  const [data, setData] = useState<CurriculoData>(
    initialData || {
      nome_completo: '',
      email: '',
      telefone: '',
      resumo_profissional: '',
      experiencias: [],
      educacao: [],
      habilidades: [],
      idiomas: [],
    }
  );

  const [isUploading, setIsUploading] = useState(false);

  const addExperiencia = () => {
    setData({
      ...data,
      experiencias: [
        ...data.experiencias,
        { titulo: '', empresa: '', data_inicio: '', data_fim: '', descricao: '' },
      ],
    });
  };

  const removeExperiencia = (index: number) => {
    setData({
      ...data,
      experiencias: data.experiencias.filter((_, i) => i !== index),
    });
  };

  const updateExperiencia = (index: number, field: keyof Experiencia, value: string) => {
    setData({
      ...data,
      experiencias: data.experiencias.map((exp, i) => (i === index ? { ...exp, [field]: value } : exp)),
    });
  };

  const addEducacao = () => {
    setData({
      ...data,
      educacao: [
        ...data.educacao,
        { curso: '', instituicao: '', ano_conclusao: '', tipo: 'graduacao' },
      ],
    });
  };

  const removeEducacao = (index: number) => {
    setData({
      ...data,
      educacao: data.educacao.filter((_, i) => i !== index),
    });
  };

  const updateEducacao = (index: number, field: keyof Educacao, value: string) => {
    setData({
      ...data,
      educacao: data.educacao.map((edu, i) => (i === index ? { ...edu, [field]: value } : edu)),
    });
  };

  const [habilidadeInput, setHabilidadeInput] = useState('');

  const commitHabilidade = () => {
    const skill = habilidadeInput.trim();
    if (skill && !data.habilidades.includes(skill)) {
      setData({ ...data, habilidades: [...data.habilidades, skill] });
    }
    setHabilidadeInput('');
  };

  const removeHabilidade = (skill: string) => {
    setData({ ...data, habilidades: data.habilidades.filter((h) => h !== skill) });
  };

  const addIdioma = () => {
    setData({
      ...data,
      idiomas: [...data.idiomas, { idioma: '', fluencia: 'Fluente' }],
    });
  };

  const removeIdioma = (index: number) => {
    setData({
      ...data,
      idiomas: data.idiomas.filter((_, i) => i !== index),
    });
  };

  const updateIdioma = (index: number, field: keyof Idioma, value: string) => {
    setData({
      ...data,
      idiomas: data.idiomas.map((idioma, i) => (i === index ? { ...idioma, [field]: value } : idioma)),
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Por favor, envie apenas arquivos PDF');
      return;
    }

    setIsUploading(true);

    try {
      // Simular parse de PDF
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Dados fictícios para demonstração
      const parsedData: CurriculoData = {
        nome_completo: 'João Silva',
        email: 'joao.silva@email.com',
        telefone: '(11) 99999-9999',
        resumo_profissional:
          'Desenvolvedor Full Stack com 5 anos de experiência em React, Node.js e TypeScript. Busco oportunidades em empresas que valorizam inovação e crescimento.',
        experiencias: [
          {
            titulo: 'Desenvolvedor Senior',
            empresa: 'Tech Solutions',
            data_inicio: '2022-01-01',
            data_fim: '',
            descricao: 'Liderança técnica de projetos, mentor de desenvolvedores juniores.',
          },
          {
            titulo: 'Desenvolvedor Pleno',
            empresa: 'Startup Inovadora',
            data_inicio: '2020-01-01',
            data_fim: '2021-12-31',
            descricao: 'Desenvolvimento de features principais e refatoração de código legado.',
          },
        ],
        educacao: [
          {
            curso: 'Bacharelado em Ciência da Computação',
            instituicao: 'Universidade Federal',
            ano_conclusao: '2020',
            tipo: 'graduacao',
          },
        ],
        habilidades: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker', 'Git'],
        idiomas: [
          { idioma: 'Português', fluencia: 'Nativo' },
          { idioma: 'Inglês', fluencia: 'Fluente' },
          { idioma: 'Espanhol', fluencia: 'Intermediário' },
        ],
      };

      setData(parsedData);

      // Aguarda 3 segundos antes de mostrar alert
      setTimeout(() => {
        alert('PDF analisado com sucesso! Dados preenchidos automaticamente.');
      }, 500);
    } catch (error) {
      console.error('Erro ao analisar PDF:', error);
      alert('Erro ao analisar o PDF. Tente novamente.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">Perfil Profissional</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Atualize suas informações de currículo</p>
        </div>

        <div className="flex items-center gap-3">
          <label className="cursor-pointer bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg px-4 py-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Upload PDF
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
          </label>

          {isUploading && (
            <span className="text-sm text-zinc-500 flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-2 border-zinc-300 border-t-zinc-600 rounded-full" />
              Analisando PDF...
            </span>
          )}
        </div>
      </div>

      {/* Status Card */}
      {data.nome_completo && (
        <Card className="bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
              <CheckCircle className="h-6 w-6" />
              <div>
                <p className="font-semibold">Currículo Preenchido!</p>
                <p className="text-sm opacity-90">Você está pronto para matching com IA</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!data.nome_completo && (
        <Card className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
              <AlertCircle className="h-6 w-6" />
              <div>
                <p className="font-semibold">Currículo Incompleto</p>
                <p className="text-sm opacity-90">Preencha suas informações para matching IA</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Coluna da Esquerda - Dados Pessoais */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Dados Pessoais</CardTitle>
              <CardDescription>Informações básicas do seu perfil</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome Completo *</Label>
                  <Input
                    id="nome"
                    value={data.nome_completo}
                    onChange={(e) => setData({ ...data, nome_completo: e.target.value })}
                    placeholder="Seu nome completo"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData({ ...data, email: e.target.value })}
                    placeholder="seu@email.com"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="telefone">Telefone *</Label>
                  <Input
                    id="telefone"
                    value={data.telefone}
                    onChange={(e) => setData({ ...data, telefone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="resumo">Resumo Profissional</Label>
                  <Textarea
                    id="resumo"
                    value={data.resumo_profissional}
                    onChange={(e) => setData({ ...data, resumo_profissional: e.target.value })}
                    placeholder="Conte sobre suas experiências e objetivos..."
                    rows={4}
                    className="resize-none"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Coluna da Direita - Habilidades */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Habilidades</CardTitle>
              <CardDescription>Lista separada por vírgula</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="habilidades">Competências *</Label>
                <div className="flex gap-2">
                  <Input
                    id="habilidades"
                    value={habilidadeInput}
                    onChange={(e) => setHabilidadeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        commitHabilidade();
                      }
                    }}
                    placeholder="Digite e pressione Enter (ex: React)"
                  />
                  <Button type="button" variant="outline" size="sm" onClick={commitHabilidade}>
                    Adicionar
                  </Button>
                </div>
                {data.habilidades.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {data.habilidades.map((habilidade) => (
                      <Badge key={habilidade} variant="secondary" className="cursor-pointer hover:bg-zinc-200" onClick={() => removeHabilidade(habilidade)}>
                        {habilidade} ✕
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Experiências */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Experiências Profissionais</CardTitle>
              <CardDescription>Sua trajetória profissional</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addExperiencia} className="text-sm">
              + Adicionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.experiencias.map((experiencia, idx) => (
            <div key={idx} className="space-y-3 p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-lg">
              <div className="flex items-start justify-between">
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">Experiência {idx + 1}</h4>
                {idx > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeExperiencia(idx)}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    Remover
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`titulo-${idx}`}>Cargo/Título *</Label>
                  <Input
                    id={`titulo-${idx}`}
                    value={experiencia.titulo}
                    onChange={(e) => updateExperiencia(idx, 'titulo', e.target.value)}
                    placeholder="Ex: Desenvolvedor Full Stack"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`empresa-${idx}`}>Empresa *</Label>
                  <Input
                    id={`empresa-${idx}`}
                    value={experiencia.empresa}
                    onChange={(e) => updateExperiencia(idx, 'empresa', e.target.value)}
                    placeholder="Ex: Google"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`inicio-${idx}`}>Data de Início *</Label>
                  <Input
                    id={`inicio-${idx}`}
                    type="date"
                    value={experiencia.data_inicio}
                    onChange={(e) => updateExperiencia(idx, 'data_inicio', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`fim-${idx}`}>Data de Término</Label>
                  <Input
                    id={`fim-${idx}`}
                    type="date"
                    value={experiencia.data_fim || ''}
                    onChange={(e) => updateExperiencia(idx, 'data_fim', e.target.value)}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`descricao-${idx}`}>Descrição</Label>
                  <Textarea
                    id={`descricao-${idx}`}
                    value={experiencia.descricao || ''}
                    onChange={(e) => updateExperiencia(idx, 'descricao', e.target.value)}
                    placeholder="Descreva suas responsabilidades e conquistas..."
                    rows={3}
                    className="resize-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Educação */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Formação Acadêmica</CardTitle>
              <CardDescription>Seu histórico educacional</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addEducacao} className="text-sm">
              + Adicionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.educacao.map((educacao, idx) => (
            <div key={idx} className="space-y-3 p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-lg">
              <div className="flex items-start justify-between">
                <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">Formação {idx + 1}</h4>
                {idx > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeEducacao(idx)}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    Remover
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor={`curso-${idx}`}>Curso *</Label>
                  <Input
                    id={`curso-${idx}`}
                    value={educacao.curso}
                    onChange={(e) => updateEducacao(idx, 'curso', e.target.value)}
                    placeholder="Ex: Bacharelado em Ciência da Computação"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`instituicao-${idx}`}>Instituição *</Label>
                  <Input
                    id={`instituicao-${idx}`}
                    value={educacao.instituicao}
                    onChange={(e) => updateEducacao(idx, 'instituicao', e.target.value)}
                    placeholder="Ex: Universidade Federal"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`ano-${idx}`}>Ano de Conclusão *</Label>
                  <Input
                    id={`ano-${idx}`}
                    type="number"
                    min="1950"
                    max="2030"
                    value={educacao.ano_conclusao}
                    onChange={(e) => updateEducacao(idx, 'ano_conclusao', e.target.value)}
                    placeholder="2020"
                    required
                  />
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Idiomas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Idiomas</CardTitle>
              <CardDescription>Idiomas que você fala e nível de fluência</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addIdioma} className="text-sm">
              + Adicionar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.idiomas.length === 0 && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Nenhum idioma adicionado ainda.
            </p>
          )}
          {data.idiomas.map((idioma, idx) => (
            <div key={idx} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end p-4 bg-zinc-50 dark:bg-zinc-800/30 rounded-lg">
              <div className="space-y-2">
                <Label htmlFor={`idioma-${idx}`}>Idioma</Label>
                <Input
                  id={`idioma-${idx}`}
                  value={idioma.idioma}
                  onChange={(e) => updateIdioma(idx, 'idioma', e.target.value)}
                  placeholder="Ex: Inglês"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`fluencia-${idx}`}>Fluência</Label>
                <select
                  id={`fluencia-${idx}`}
                  value={idioma.fluencia}
                  onChange={(e) => updateIdioma(idx, 'fluencia', e.target.value)}
                  className="w-full px-3 py-2 h-10 bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Básico">Básico</option>
                  <option value="Intermediário">Intermediário</option>
                  <option value="Avançado">Avançado</option>
                  <option value="Fluente">Fluente</option>
                  <option value="Nativo">Nativo</option>
                </select>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeIdioma(idx)}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                Remover
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Botão de Salvar */}
      <div className="flex items-center justify-between pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          {data.nome_completo ? '✓ Currículo completo!' : '⚠️ Preencha todas as informações obrigatórias'}
        </div>
        <Button
          type="submit"
          disabled={!data.nome_completo || isSubmitting}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-3 rounded-lg flex items-center gap-2 transition-all cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
              Salvando...
            </>
          ) : (
            <>
              <Save className="h-5 w-5" />
              Salvar Currículo
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
