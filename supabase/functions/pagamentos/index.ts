// Cria e cancela assinaturas no Mercado Pago. Exige usuário logado (verify_jwt).
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
const MP = 'https://api.mercadopago.com';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ erro: 'Método inválido' }, 405);
  const token = Deno.env.get('MP_ACCESS_TOKEN');
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const { data: { user } } = await db.auth.getUser(jwt);
  if (!user?.email) return json({ erro: 'Entre na sua conta para continuar.' }, 401);
  if (!token) return json({ erro: 'Os pagamentos ainda não estão abertos.', codigo: 'nao_configurado' }, 503);
  const corpo = await req.json().catch(() => ({}));
  const cab = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  if (corpo.acao === 'cancelar') {
    const { data: a } = await db.from('assinaturas').select('id,status,mp_preapproval_id').eq('id', String(corpo.assinatura_id)).eq('user_id', user.id).maybeSingle();
    if (!a) return json({ erro: 'Assinatura não encontrada.' }, 404);
    if (a.mp_preapproval_id && a.status !== 'cancelada') {
      const r = await fetch(`${MP}/preapproval/${a.mp_preapproval_id}`, { method: 'PUT', headers: cab, body: JSON.stringify({ status: 'cancelled' }) });
      if (!r.ok) { console.error('cancelar', r.status, await r.text()); return json({ erro: 'O Mercado Pago não confirmou o cancelamento. Tente de novo.' }, 502); }
    }
    await db.from('assinaturas').update({ status: 'cancelada', cancelada_em: new Date().toISOString() }).eq('id', a.id);
    return json({ ok: true });
  }

  // Compra avulsa: produto, workshop ou aula particular. O pedido já foi criado e validado pelo banco.
  if (corpo.acao === 'pedido') {
    const { data: o } = await db.from('pedidos').select('id,titulo,quantidade,valor_centavos,frete_centavos,status,created_at').eq('id', String(corpo.pedido_id)).eq('user_id', user.id).maybeSingle();
    const limite = o ? new Date(new Date(o.created_at).getTime() + 3600e3) : null;
    if (!o || o.status !== 'pendente' || !limite || limite.getTime() < Date.now() + 60e3) return json({ erro: 'Este pedido não está mais aberto. Faça um novo.' }, 400);
    const site = Deno.env.get('SITE_URL') ?? 'https://guitarramaster.com.br', volta = (s: string) => `${site}/conta/pedidos?situacao=${s}`;
    const r = await fetch(`${MP}/checkout/preferences`, {
      method: 'POST', headers: { ...cab, 'X-Idempotency-Key': crypto.randomUUID() },
      body: JSON.stringify({
        items: [{ id: o.id, title: `Guitarra Master: ${o.titulo}`.slice(0, 250), quantity: 1, currency_id: 'BRL', unit_price: o.valor_centavos / 100 }, ...(o.frete_centavos ? [{ id: 'frete', title: 'Frete', quantity: 1, currency_id: 'BRL', unit_price: o.frete_centavos / 100 }] : [])],
        external_reference: `pedido:${o.id}`, back_urls: { success: volta('ok'), pending: volta('ok'), failure: volta('falhou') }, auto_return: 'approved', statement_descriptor: 'GUITARRAMASTER',
        // Boleto fica de fora: a reserva de estoque e de vaga dura 1 hora.
        payment_methods: { excluded_payment_types: [{ id: 'ticket' }] }, expires: true, expiration_date_to: limite.toISOString(),
      }),
    });
    const mp = await r.json().catch(() => ({}));
    if (!r.ok || !mp.init_point) { console.error('preferencia', r.status, JSON.stringify(mp)); return json({ erro: 'O Mercado Pago não respondeu como esperado. Tente de novo em instantes.' }, 502); }
    return json({ url: mp.init_point });
  }

  // O Mercado Pago exige que a conta que paga tenha este e-mail; ele pode ser diferente do login no site.
  const pagador = String(corpo.email_pagador || user.email).trim().toLowerCase();
  if (pagador.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pagador)) return json({ erro: 'Confira o e-mail da sua conta no Mercado Pago.' }, 400);

  // Preço e título vêm sempre do banco, nunca do navegador.
  let alvo: { curso_id?: number; trilha_id?: number; particular?: boolean }, titulo: string, valor: number, periodicidade: 'mensal' | 'anual';
  if (corpo.acao === 'mensal') {
    const { data: c } = await db.from('cursos').select('id,titulo,preco_mensal_centavos,gratuito,status,libera_em').eq('id', Number(corpo.curso_id)).maybeSingle();
    if (!c || c.status !== 'publicado' || c.gratuito || !c.preco_mensal_centavos) return json({ erro: 'Este curso não está à venda.' }, 400);
    if (c.libera_em && new Date(c.libera_em) > new Date()) return json({ erro: 'As vendas deste curso ainda não abriram.' }, 400);
    alvo = { curso_id: c.id }; titulo = c.titulo; valor = c.preco_mensal_centavos; periodicidade = 'mensal';
  } else if (corpo.acao === 'anual') {
    const { data: t } = await db.from('trilhas').select('id,nome,preco_anual_centavos,ativa').eq('id', Number(corpo.trilha_id)).maybeSingle();
    if (!t?.ativa || !t.preco_anual_centavos) return json({ erro: 'Este plano não está à venda.' }, 400);
    const { count } = await db.from('cursos').select('id', { count: 'exact', head: true }).eq('trilha_id', t.id).eq('status', 'publicado').or(`libera_em.is.null,libera_em.lte.${new Date().toISOString()}`);
    if (!count) return json({ erro: 'As vendas desta trilha ainda não abriram.' }, 400);
    alvo = { trilha_id: t.id }; titulo = `Trilha ${t.nome} (anual)`; valor = t.preco_anual_centavos; periodicidade = 'anual';
  } else if (corpo.acao === 'particular') {
    const { data: c } = await db.from('config_particulares').select('aberta,valor_mensal_centavos,aulas_mes').eq('id', 1).maybeSingle();
    if (!c?.aberta || !c.valor_mensal_centavos) return json({ erro: 'O plano mensal de aulas particulares não está aberto.' }, 400);
    alvo = { particular: true }; titulo = `Aulas particulares, ${c.aulas_mes} por mês`; valor = c.valor_mensal_centavos; periodicidade = 'mensal';
  } else return json({ erro: 'Pedido inválido.' }, 400);

  const { data: ja } = await db.from('assinaturas').select('id').eq('user_id', user.id).match(alvo).eq('status', 'ativa').gt('valido_ate', new Date().toISOString()).limit(1);
  if (ja?.length) return json({ erro: 'Você já tem esta assinatura ativa.' }, 409);

  const { data: nova, error } = await db.from('assinaturas').insert({ user_id: user.id, ...alvo, periodicidade, valor_centavos: valor }).select('id').single();
  if (error) { console.error(error); return json({ erro: 'Não foi possível iniciar a assinatura.' }, 500); }
  const site = Deno.env.get('SITE_URL') ?? 'https://guitarramaster.com.br';
  const r = await fetch(`${MP}/preapproval`, {
    method: 'POST', headers: { ...cab, 'X-Idempotency-Key': nova.id },
    body: JSON.stringify({
      reason: `Guitarra Master: ${titulo}`, external_reference: nova.id, payer_email: pagador, back_url: `${site}/conta?assinatura=ok`, status: 'pending',
      auto_recurring: { frequency: periodicidade === 'anual' ? 12 : 1, frequency_type: 'months', transaction_amount: valor / 100, currency_id: 'BRL' },
    }),
  });
  const mp = await r.json().catch(() => ({}));
  if (!r.ok || !mp.init_point) {
    console.error('preapproval', r.status, JSON.stringify(mp));
    await db.from('assinaturas').delete().eq('id', nova.id);
    // Recusas ligadas ao e-mail do pagador: a pessoa consegue resolver, então a mensagem diz como.
    const motivo = String(mp.message ?? '');
    if (r.status === 400 && motivo === 'User bad request') return json({ erro: 'O Mercado Pago não encontrou conta com este e-mail. Informe o e-mail da sua conta lá ou crie uma, grátis, em mercadopago.com.br.' }, 400);
    if (r.status === 400 && motivo.startsWith('Both payer and collector')) return json({ erro: 'O Mercado Pago não aceita este e-mail nesta compra. Use o e-mail de outra conta do Mercado Pago.' }, 400);
    return json({ erro: 'O Mercado Pago não respondeu como esperado. Tente de novo em instantes.' }, 502);
  }
  await db.from('assinaturas').update({ mp_preapproval_id: mp.id }).eq('id', nova.id);
  return json({ url: mp.init_point });
});
