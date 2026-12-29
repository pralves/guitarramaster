import { FormCurso } from '@/components/FormCurso';
import { opcoesCurso } from '@/lib/opcoes';
export default async function Novo() { const { instrumentos, trilhas, professores, admin } = await opcoesCurso(); return <><h1 className="h2">Novo curso</h1><p className="mt-3 text-slate-300">Salve os dados do curso; as aulas entram em seguida.</p><FormCurso {...{ instrumentos, trilhas, professores, admin }} /></>; }
