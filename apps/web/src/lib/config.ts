// URL e chave publicável são públicas por natureza; a segurança fica nas permissões (RLS) do banco.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mzznkuoguowokkabcbjf.supabase.co';
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_fA-IfFieQbbOEM7OGz8NIg_ncYx2X8h';
export const siteUrl = () => process.env.SITE_URL || 'http://localhost:3000';
export const indexavel = () => process.env.ALLOW_INDEXING === 'true';
export const loginGoogle = () => process.env.GOOGLE_LOGIN === 'true';
export const EMPRESA = { nome: 'EletroStar Software & Hardware Ltda', cnpj: '25.278.670/0001-03', endereco: 'Rua Correa Dutra, 149, sala 102, Flamengo, Rio de Janeiro/RJ, CEP 22210-050', email: 'contato@guitarramaster.com.br' };
