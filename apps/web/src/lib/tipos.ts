export type Papel = 'aluno' | 'professor' | 'admin';
export type StatusCurso = 'rascunho' | 'em_aprovacao' | 'publicado' | 'recusado' | 'encerrado';
export type Formato = 'gravado' | 'ao_vivo' | 'hibrido';
export interface Perfil { id: string; email: string; nome: string; telefone: string | null; estado: string | null; instrumento: string | null; data_nascimento: string | null; responsavel_nome: string | null; aceita_novidades: boolean; papel: Papel; bloqueado: boolean; created_at: string }
export interface Trilha { id: number; slug: string; nome: string; descricao: string | null; preco_anual_centavos: number | null; ativa: boolean; ordem: number }
export interface Instrumento { id: number; nome: string; ativo: boolean; ordem: number }
export interface Curso { id: number; slug: string; titulo: string; resumo: string | null; descricao: string | null; instrumento_id: number | null; trilha_id: number | null; nivel: string | null; formato: Formato; professor_id: string | null; professor_nome: string; inicio: string | null; fim: string | null; libera_em: string | null; vagas: number | null; gratuito: boolean; preco_mensal_centavos: number | null; banner_url: string | null; status: StatusCurso; motivo_recusa: string | null; ordem: number }
export interface Aula { id: number; curso_id: number; ordem: number; titulo: string; descricao: string | null; data_hora: string | null; duracao_min: number | null; amostra: boolean; publicada: boolean }
export interface Conteudo { aula_id: number; video_provedor: 'bunny' | 'youtube' | null; video_id: string | null; zoom_url: string | null }
export interface Material { id: number; aula_id: number; tipo: 'arquivo' | 'link'; titulo: string; url: string | null; caminho: string | null }
export interface Banner { id: number; titulo: string; subtitulo: string | null; imagem_url: string; imagem_mobile_url: string | null; link: string | null; texto_botao: string | null; inicio: string | null; fim: string | null; ativo: boolean; ordem: number }
export interface Pergunta { id: number; aula_id: number; user_id: string; texto: string; resposta: string | null; respondida_em: string | null; visivel_turma: boolean; created_at: string }
export interface Comentario { id: number; aula_id: number; user_id: string; autor_nome: string; texto: string; denunciado: boolean; oculto: boolean; created_at: string }
export interface Assinatura { id: string; curso_id: number | null; trilha_id: number | null; periodicidade: 'mensal' | 'anual'; valor_centavos: number; status: 'pendente' | 'ativa' | 'suspensa' | 'cancelada'; valido_ate: string | null; created_at: string }
export const NOME_FORMATO: Record<Formato, string> = { gravado: 'Gravado', ao_vivo: 'Ao vivo', hibrido: 'Ao vivo e gravado' };
export const NOME_STATUS: Record<StatusCurso, string> = { rascunho: 'Rascunho', em_aprovacao: 'Em aprovação', publicado: 'Publicado', recusado: 'Recusado', encerrado: 'Encerrado' };
