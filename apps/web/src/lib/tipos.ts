export type Papel = 'aluno' | 'professor' | 'admin';
export type StatusCurso = 'rascunho' | 'em_aprovacao' | 'publicado' | 'recusado' | 'encerrado';
export type Formato = 'gravado' | 'ao_vivo' | 'hibrido';
export interface Perfil { id: string; email: string; nome: string; telefone: string | null; estado: string | null; instrumento: string | null; data_nascimento: string | null; responsavel_nome: string | null; aceita_novidades: boolean; papel: Papel; bloqueado: boolean; created_at: string }
export interface Trilha { id: number; slug: string; nome: string; descricao: string | null; preco_anual_centavos: number | null; ativa: boolean; ordem: number }
export interface Instrumento { id: number; nome: string; ativo: boolean; ordem: number }
export interface Curso { id: number; slug: string; titulo: string; resumo: string | null; descricao: string | null; instrumento_id: number | null; trilha_id: number | null; nivel: string | null; formato: Formato; professor_id: string | null; professor_nome: string; inicio: string | null; fim: string | null; libera_em: string | null; vagas: number | null; gratuito: boolean; preco_mensal_centavos: number | null; banner_url: string | null; status: StatusCurso; motivo_recusa: string | null; em_breve: boolean; ordem: number }
export interface Aula { id: number; curso_id: number; ordem: number; titulo: string; descricao: string | null; data_hora: string | null; duracao_min: number | null; amostra: boolean; publicada: boolean }
export interface Conteudo { aula_id: number; video_provedor: 'bunny' | 'youtube' | null; video_id: string | null; zoom_url: string | null }
export interface Material { id: number; aula_id: number; tipo: 'arquivo' | 'link'; titulo: string; url: string | null; caminho: string | null }
export interface Banner { id: number; titulo: string; subtitulo: string | null; imagem_url: string; imagem_mobile_url: string | null; link: string | null; texto_botao: string | null; inicio: string | null; fim: string | null; ativo: boolean; ordem: number }
export interface Pergunta { id: number; aula_id: number; user_id: string; texto: string; resposta: string | null; respondida_em: string | null; visivel_turma: boolean; video_id: string | null; resposta_video: string | null; created_at: string }
export interface Comentario { id: number; aula_id: number; user_id: string; autor_nome: string; texto: string; denunciado: boolean; oculto: boolean; created_at: string }
export interface Assinatura { id: string; particular: boolean; curso_id: number | null; trilha_id: number | null; periodicidade: 'mensal' | 'anual'; valor_centavos: number; status: 'pendente' | 'ativa' | 'suspensa' | 'cancelada'; valido_ate: string | null; created_at: string }
export const NOME_FORMATO: Record<Formato, string> = { gravado: 'Gravado', ao_vivo: 'Ao vivo', hibrido: 'Ao vivo e gravado' };
export const NOME_STATUS: Record<StatusCurso, string> = { rascunho: 'Rascunho', em_aprovacao: 'Em aprovação', publicado: 'Publicado', recusado: 'Recusado', encerrado: 'Encerrado' };

export type Moderacao = 'pendente' | 'aprovado' | 'recusado';
export interface ConteudoEditorial { id: number; tipo: 'entrevista' | 'blog'; slug: string; titulo: string; resumo: string | null; corpo: string | null; tema: Tema | null; convidado_nome: string | null; convidado_bio: string | null; convidado_link: string | null; imagem_url: string | null; youtube_id: string | null; publicado: boolean; publicado_em: string }
export interface Produto { id: number; tipo: 'proprio' | 'afiliado'; slug: string; titulo: string; resumo: string | null; descricao: string | null; categoria: string; imagem_url: string | null; link_afiliado: string | null; preco_centavos: number | null; frete_centavos: number | null; prazo_dias: number | null; estoque: number; isbn: string | null; ativo: boolean; destaque: boolean; ordem: number }
export interface Workshop { id: number; slug: string; titulo: string; resumo: string | null; descricao: string | null; imagem_url: string | null; inicio: string; fim: string | null; local_nome: string; endereco: string | null; cidade: string; vagas: number; preco_centavos: number; publicado: boolean }
export interface ConfigParticulares { aberta: boolean; descricao: string | null; valor_centavos: number | null; duracao_min: number; valor_mensal_centavos: number | null; aulas_mes: number }
export interface Saldo { assinatura: string; ate: string; total: number; usadas: number }
export interface ProximoCurso { id: number; titulo: string; nivel: string | null; resumo: string | null; trilha: string | null; formato: Formato; inicio: string; aulas: number; temas: string[] }
export interface Treino { id: number; dia: string; minutos: number; foco: string | null }
export interface Disponibilidade { id: number; dia_semana: number; inicio: string; fim: string }
export interface Particular { id: number; user_id: string; instrumento: string | null; objetivo: string; preferencias: string; status: 'solicitada' | 'confirmada' | 'realizada' | 'recusada' | 'cancelada'; inicio: string | null; duracao_min: number | null; valor_centavos: number | null; mensagem: string | null; modalidade: 'avulsa' | 'mensal'; opcoes: string[]; assinatura_id: string | null; created_at: string }
export interface Pedido { id: string; user_id: string; tipo: 'produto' | 'workshop' | 'particular'; produto_id: number | null; workshop_id: number | null; particular_id: number | null; titulo: string; quantidade: number; valor_centavos: number; frete_centavos: number; endereco: Record<string, string> | null; status: 'pendente' | 'pago' | 'enviado' | 'entregue' | 'cancelado' | 'devolvido'; rastreio: string | null; pago_em: string | null; created_at: string }
export interface Curriculo { user_id: string; slug: string; nome_artistico: string; foto_path: string | null; titulo: string | null; cidade: string | null; estado: string | null; bio: string | null; instrumentos: string[]; estilos: string[]; nivel: string | null; interesse: 'profissional' | 'amador' | 'ambos'; disponibilidade: string | null; youtube_id: string | null; link: string | null; status: Moderacao; motivo: string | null; denunciado: boolean }
export interface Experiencia { id: number; user_id: string; tipo: string; titulo: string; local: string | null; ano_inicio: number | null; ano_fim: number | null; descricao: string | null }
export interface Cache { id: number; servico: string; minimo_centavos: number; fonte: string; ativo: boolean; ordem: number }
export type TipoAnuncio = 'formar_banda' | 'procuro_musico' | 'procuro_banda' | 'ofereco_show';
export interface Anuncio { id: number; user_id: string; autor_nome: string; tipo: TipoAnuncio; titulo: string; descricao: string; instrumentos: string[]; estilos: string[]; cidade: string; estado: string; interesse: 'profissional' | 'amador'; cache_id: number | null; musicos: number | null; valor_centavos: number | null; ativo: boolean; status: Moderacao; motivo: string | null; denunciado: boolean; created_at: string }
export interface Post { id: number; user_id: string; autor_nome: string; tipo: 'video' | 'audio' | 'texto'; titulo: string; texto: string | null; instrumento: string | null; estilo: string | null; youtube_id: string | null; midia_path: string | null; curtidas: number; status: Moderacao; motivo: string | null; denunciado: boolean; created_at: string }
export type Tema = 'teoria' | 'musica' | 'guitarra';
export const NOME_TEMA: Record<Tema, string> = { teoria: 'Teoria musical', musica: 'Música', guitarra: 'Guitarra' };
export const NOME_ANUNCIO: Record<TipoAnuncio, string> = { formar_banda: 'Quero formar uma banda', procuro_musico: 'Procuro músico', procuro_banda: 'Procuro banda', ofereco_show: 'Ofereço show' };
export const NOME_POST = { video: 'Vídeo', audio: 'Áudio', texto: 'Texto' } as const;
export const NOME_MODERACAO: Record<Moderacao, string> = { pendente: 'Aguardando aprovação', aprovado: 'Publicado', recusado: 'Recusado' };
export const NOME_EXPERIENCIA: Record<string, string> = { banda: 'Banda', show: 'Show', gravacao: 'Gravação', ensino: 'Ensino', formacao: 'Formação', premio: 'Prêmio', outro: 'Outro' };
export const NOME_PEDIDO: Record<Pedido['status'], string> = { pendente: 'Aguardando pagamento', pago: 'Pago', enviado: 'Enviado', entregue: 'Entregue', cancelado: 'Cancelado', devolvido: 'Devolvido' };
export const NOME_PARTICULAR: Record<Particular['status'], string> = { solicitada: 'Aguardando o professor', confirmada: 'Confirmada', realizada: 'Realizada', recusada: 'Recusada', cancelada: 'Cancelada' };
export const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado', 'Profissional'];
export const PUBLICACAO_18 = 'A publicação fica disponível a partir dos 17 anos, com a data de nascimento informada em Minha área.';
export const nomeAssinatura = (a: { particular: boolean; cursos: { titulo: string } | null; trilhas: { nome: string } | null }) => (a.particular ? 'Aulas particulares, plano mensal' : a.cursos?.titulo ?? `Trilha ${a.trilhas?.nome ?? ''}`);
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
