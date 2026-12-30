import { reaisCampo } from '@gm/core';
import { inicioMes, lancamentos, lerMes, mudaMes } from '@/lib/financeiro';
import { data, dataHora } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import { NOME_PEDIDO, type Pedido } from '@/lib/tipos';
/** Célula de CSV para o Excel em português; o apóstrofo evita que um texto vire fórmula. */
const cel = (v: unknown) => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; };
export async function GET(req: Request) {
  const { db } = await exigirAdmin(), u = new URL(req.url).searchParams, tipo = u.get('tipo'), m = lerMes(u.get('mes') ?? undefined); let nome = '', linhas: unknown[][] = [];
  if (tipo === 'financeiro') { nome = `financeiro-${m}`; linhas = [['Data', 'Origem', 'Descrição', 'Cliente', 'E-mail', 'Valor bruto', 'Situação'], ...(await lancamentos(db, inicioMes(m), inicioMes(mudaMes(m, 1)))).map((x) => [dataHora(x.quando), x.origem, x.descricao, x.cliente, x.email, reaisCampo(x.valor), x.devolvido ? 'Devolvido' : 'Recebido'])]; }
  else if (tipo === 'pedidos') { nome = 'pedidos'; const { data: d } = await db.from('pedidos').select('*,perfis(nome,email)').order('created_at', { ascending: false }).limit(1000); linhas = [['Data', 'Tipo', 'Item', 'Quantidade', 'Total', 'Situação', 'Rastreio', 'Cliente', 'E-mail', 'Entregar para', 'Telefone', 'Endereço', 'CEP'], ...((d ?? []) as (Pedido & { perfis: { nome: string; email: string } | null })[]).map((p) => { const e = p.endereco; return [dataHora(p.created_at), p.tipo, p.titulo, p.quantidade, reaisCampo(p.valor_centavos + p.frete_centavos), NOME_PEDIDO[p.status], p.rastreio, p.perfis?.nome, p.perfis?.email, e?.nome, e?.telefone, e ? `${e.rua}, ${e.numero} ${e.complemento ?? ''}, ${e.bairro}, ${e.cidade}/${e.uf}` : '', e?.cep]; })]; }
  else if (tipo === 'inscritos') { nome = 'inscritos'; const { data: d } = await db.from('pedidos').select('created_at,titulo,perfis(nome,email,telefone)').eq('tipo', 'workshop').eq('workshop_id', Number(u.get('id')) || 0).eq('status', 'pago').order('created_at'); linhas = [['Nome', 'E-mail', 'Telefone', 'Inscrição', 'Presença'], ...((d ?? []) as unknown as { created_at: string; perfis: { nome: string; email: string; telefone: string | null } | null }[]).map((p) => [p.perfis?.nome, p.perfis?.email, p.perfis?.telefone, data(p.created_at), ''])]; }
  else if (tipo === 'novidades') { nome = 'avisos-por-email'; const { data: d } = await db.from('perfis').select('nome,email,estado,instrumento').eq('aceita_novidades', true).eq('bloqueado', false).order('nome').limit(1000); linhas = [['Nome', 'E-mail', 'Estado', 'Instrumento'], ...(d ?? []).map((p) => [p.nome, p.email, p.estado, p.instrumento])]; }
  else return new Response('Tipo inválido', { status: 400 });
  return new Response(`\uFEFF${linhas.map((l) => l.map(cel).join(';')).join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nome}.csv"`, 'Cache-Control': 'no-store' } });
}
