-- Ao inserir, a função tem_acesso_curso ainda não enxerga a linha nova; o professor precisa lê-la de volta.
alter policy cursos_le on public.cursos using (status = 'publicado' or professor_id = (select auth.uid()) or privado.tem_acesso_curso(id));
