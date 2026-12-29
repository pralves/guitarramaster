// Recebe os avisos do Mercado Pago. Sem JWT: a autenticidade vem da assinatura x-signature.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { assinaturaValida, calcularValidade, situacaoDaAssinatura } from '../_shared/mp.ts';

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
  const buscar = async (caminho: string) => {
    const r = await fetch(`https://api.mercadopago.com${caminho}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error(`${caminho} ${r.status}`);
    return r.json();
  };
  const tipo = String(corpo.type ?? url.searchParams.get('type') ?? '');
  try {
    if (tipo === 'subscription_preapproval') {
      const p = await buscar(`/preapproval/${dataId}`);
      const status = situacaoDaAssinatura(p.status);
      const { data: atual } = await db.from('assinaturas').select('id,status').eq('mp_preapproval_id', p.id).maybeSingle();
      // Cancelada não volta: uma nova compra cria outra assinatura. O acesso depende do pagamento, não deste aviso.
      if (atual && atual.status !== 'cancelada' && status !== 'pendente') {
        const { error } = await db.from('assinaturas').update({ status, ...(status === 'cancelada' ? { cancelada_em: new Date().toISOString() } : {}) }).eq('id', atual.id);
        if (error) throw error;
      }
    } else if (tipo === 'subscription_authorized_payment') {
      const f = await buscar(`/authorized_payments/${dataId}`);
      const { data: a } = await db.from('assinaturas').select('id,periodicidade,valido_ate').eq('mp_preapproval_id', f.preapproval_id).maybeSingle();
      if (!a) return resposta('assinatura desconhecida');
      const situacao = String(f.payment?.status ?? f.status), quando = new Date(f.debit_date ?? f.date_created);
      const { error } = await db.from('pagamentos').upsert({ id: String(f.id), assinatura_id: a.id, valor_centavos: Math.round(Number(f.transaction_amount) * 100), status: situacao, pago_em: situacao === 'approved' ? quando.toISOString() : null });
      if (error) throw error;
      if (situacao === 'approved') {
        const fim = calcularValidade(quando, a.periodicidade);
        if (!a.valido_ate || new Date(a.valido_ate) < fim) {
          const { error: e } = await db.from('assinaturas').update({ valido_ate: fim.toISOString() }).eq('id', a.id);
          if (e) throw e;
        }
        await db.from('assinaturas').update({ status: 'ativa' }).eq('id', a.id).eq('status', 'pendente');
      } else if (situacao === 'refunded' || situacao === 'charged_back') {
        const { error: e } = await db.from('assinaturas').update({ valido_ate: new Date().toISOString() }).eq('id', a.id);
        if (e) throw e;
      }
    }
    return resposta('ok');
  } catch (e) {
    console.error('webhook', tipo, dataId, e);
    return resposta('erro', 500); // o Mercado Pago tenta de novo
  }
});
