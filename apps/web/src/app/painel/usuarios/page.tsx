import { Formulario } from '@/components/Forms';
import { Cabeca } from '@/components/Painel';
import { salvarUsuario } from '@/lib/acoes/painel';
import { data } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import type { Perfil } from '@/lib/tipos';
export default async function Usuarios({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { db, perfil } = await exigirAdmin(), q = ((await searchParams).q ?? '').replace(/[^\p{L}\p{N}@._ +-]/gu, '').trim();
  let c = db.from('perfis').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(50); if (q) c = c.or(`nome.ilike."%${q}%",email.ilike."%${q}%"`);
  const { data: us, count } = await c;
  return <><Cabeca titulo="Usuários" acao={<a className="btn2 mini" href="/painel/exportar?tipo=novidades">Baixar lista de avisos por e-mail</a>}>Troque o perfil para dar acesso de professor ou administrador, ou bloqueie uma conta.</Cabeca><form className="mt-6 flex max-w-xl items-end gap-3"><label className="rotulo flex-1">Buscar por nome ou e-mail<input className="campo" name="q" defaultValue={q} /></label><button className="btn mini mb-1.5">Buscar</button></form><p className="mt-4 text-sm text-slate-400">{count ?? 0} encontrados, até 50 por vez.</p>
    <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">{((us ?? []) as Perfil[]).map((u) => <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 py-4"><div><p className="font-bold">{u.nome || 'Sem nome'}</p><p className="text-sm text-slate-300">{u.email}, desde {data(u.created_at)}{u.responsavel_nome ? `, responsável: ${u.responsavel_nome}` : ''}</p></div>
      {u.id === perfil.id ? <span className="selo">Você</span> : <Formulario acao={salvarUsuario} className="flex flex-wrap items-center gap-4"><input type="hidden" name="id" value={u.id} /><select aria-label="Perfil" className="campo mt-0 w-auto py-2 text-sm" name="papel" defaultValue={u.papel}><option value="aluno">Aluno</option><option value="professor">Professor</option><option value="admin">Administrador</option></select><label className="flex gap-2 text-sm"><input type="checkbox" name="bloqueado" defaultChecked={u.bloqueado} /> Bloqueado</label><button className="btn2 mini">Salvar</button></Formulario>}</li>)}</ul></>;
}
