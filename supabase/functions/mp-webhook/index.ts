// Recebe os avisos do Mercado Pago. Sem JWT: a autenticidade vem da assinatura x-signature.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { assinaturaValida, calcularValidade, DEVOLVIDO, devolucaoEncerraAcesso, situacaoDaAssinatura } from '../_shared/mp.ts';

const resposta = (t: string, status = 200) => new Response(t, { status });

Deno.serve(async (req) => {
  const token = Deno.env.get('MP_ACCESS_TOKEN'), segredo = Deno.env.get('MP_WEBHOOK_SECRET') ?? '';
  if (!token || !segredo) return resposta('nao configurado', 503);
  const url = new URL(req.url);
  const corpo = await req.json().catch(() => ({}));
  const dataId = url.searchParams.get('data.id');
  if (!(await assinaturaValida({ segredo, cabecalho: req.headers.get('x-signature'), requestId: req.headers.get('x-request-id'), dataId }))) return resposta('assinatura invalida', 401);
  if (!dataId || !/^[A-Za-z0-9_-]+$/.test(dataId)) return resposta('ignorado');

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const mp = (caminho: string, init: RequestInit = {}) => fetch(`https://api.mercadopago.com${caminho}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  const buscar = async (caminho: string) => {
    const r = await mp(caminho);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`${caminho} ${r.status}`);
    return r.json();
  };
  // deno-lint-ignore no-explicit-any
  const registrarCobranca = async (f: any, situacao: string) => {
    const { data: a, error: e0 } = await db.from('assinaturas').select('id,status,periodicidade,valido_ate,mp_preapproval_id').eq('mp_preapproval_id', f.preapproval_id).maybeSingle();
    if (e0) throw e0;
    if (!a) return;
    const { data: antes, error: e1 } = await db.from('pagamentos').select('status,pago_em').eq('id', String(f.id)).maybeSingle();
    if (e1) throw e1;
    const devolvido = DEVOLVIDO.includes(situacao);
    if (antes && DEVOLVIDO.includes(antes.status) && !devolvido) return; // aviso atrasado não desfaz a devolução
    const quando = new Date(antes?.pago_em ?? f.debit_date ?? f.date_created), pago = situacao === 'approved' || devolvido;
    if (situacao === 'approved') {
      const fim = calcularValidade(quando, a.periodicidade);
      const muda = { ...(!a.valido_ate || new Date(a.valido_ate) < fim ? { valido_ate: fim.toISOString() } : {}), ...(a.status === 'pendente' ? { status: 'ativa' } : {}) };
      if (Object.keys(muda).length) { const { error } = await db.from('assinaturas').update(muda).eq('id', a.id); if (error) throw error; }
    } else if (devolvido && devolucaoEncerraAcesso(a.valido_ate, quando, a.periodicidade)) {
      // Devolvido o período atual: encerra o acesso e cancela no Mercado Pago, para não cobrar de novo.
      if (a.status !== 'cancelada') {
        const r = await mp(`/preapproval/${a.mp_preapproval_id}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) });
        if (!r.ok) {
          const p = await buscar(`/preapproval/${a.mp_preapproval_id}`);
          if (p?.status !== 'cancelled') throw new Error(`cancelar ${r.status}`);
        }
      }
      const agora = new Date().toISOString();
      const { error } = await db.from('assinaturas').update({ valido_ate: agora, ...(a.status !== 'cancelada' ? { status: 'cancelada', cancelada_em: agora } : {}) }).eq('id', a.id);
      if (error) throw error;
    }
    const { error } = await db.from('pagamentos').upsert({ id: String(f.id), assinatura_id: a.id, valor_centavos: Math.round(Number(f.transaction_amount) * 100), status: situacao, pago_em: pago ? quando.toISOString() : null });
    if (error) throw error;
  };
  const tipo = String(corpo.type ?? url.searchParams.get('type') ?? '');
  try {
    if (tipo === 'subscription_preapproval') {
      const p = await buscar(`/preapproval/${dataId}`);
      if (!p) return resposta('ignorado');
      const status = situacaoDaAssinatura(p.status);
      const { data: atual } = await db.from('assinaturas').select('id,status').eq('mp_preapproval_id', p.id).maybeSingle();
      // Cancelada não volta: uma nova compra cria outra assinatura. O acesso depende do pagamento, não deste aviso.
      if (atual && atual.status !== 'cancelada' && status !== 'pendente') {
        const { error } = await db.from('assinaturas').update({ status, ...(status === 'cancelada' ? { cancelada_em: new Date().toISOString() } : {}) }).eq('id', atual.id);
        if (error) throw error;
      }
    } else if (tipo === 'subscription_authorized_payment') {
      const f = await buscar(`/authorized_payments/${dataId}`);
      if (f) await registrarCobranca(f, String(f.payment?.status ?? f.status));
    } else if (tipo === 'payment') {
      const pg = await buscar(`/v1/payments/${dataId}`);
      const pedido = String(pg?.external_reference ?? '').match(/^pedido:([0-9a-f-]{36})$/)?.[1];
      if (pedido) {
        const feito = pg.status === 'approved' && pg.currency_id === 'BRL' ? await db.rpc('confirmar_pedido', { p_id: pedido, p_pagamento: dataId, p_valor_centavos: Math.round(Number(pg.transaction_amount) * 100) })
          : DEVOLVIDO.includes(pg.status) ? await db.rpc('devolver_pedido', { p_id: pedido, p_pagamento: dataId }) : null;
        if (feito?.error) throw feito.error;
      // Assinaturas: só as devoluções chegam por aqui; o pagamento já é tratado pelo aviso da cobrança.
      } else if (pg && DEVOLVIDO.includes(pg.status)) {
        const achadas = await buscar(`/authorized_payments/search?payment_id=${dataId}`);
        const f = achadas?.results?.find((x: { payment?: { id?: number | string } }) => String(x.payment?.id) === dataId);
        if (f) await registrarCobranca(f, pg.status);
      }
    }
    return resposta('ok');
  } catch (e) {
    console.error('webhook', tipo, dataId, e);
    return resposta('erro', 500); // o Mercado Pago tenta de novo
  }
});
