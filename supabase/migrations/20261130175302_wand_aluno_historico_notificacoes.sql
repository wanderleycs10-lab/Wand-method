-- Marcadores de leitura independentes das tabelas operacionais.
create table public.wand_aluno_leituras_notificacoes (
  destinatario_id uuid not null references auth.users(id) on delete cascade,
  fonte text not null check (fonte in ('fotografia', 'autorizacao_foto', 'avaliacao_fisica')),
  referencia text not null,
  lida_em timestamptz not null default now(),
  primary key (destinatario_id, fonte, referencia)
);
alter table public.wand_aluno_leituras_notificacoes enable row level security;
revoke all on public.wand_aluno_leituras_notificacoes from public, anon, authenticated;
create policy wand_aluno_leituras_titular on public.wand_aluno_leituras_notificacoes
  for select to authenticated using (destinatario_id = (select auth.uid()));

create function public.wand_aluno_historico_avisos()
returns table (fonte text, id text, titulo text, destino text, criada_em timestamptz, lida boolean, status text)
language sql stable security definer set search_path = ''
as $$
  with titular as (
    select a.id from public.alunos a where a.user_id = (select auth.uid())
  ),
  pedidos as (
    select 'fotografia'::text as fonte, p.id::text as id, p.criada_em, p.status
    from public.wand_solicitacoes_fotograficas p join titular t on t.id = p.aluno_id
    union all
    select 'autorizacao_foto', p.id::text, p.solicitado_em, p.status
    from public.wand_pedidos_autorizacao_foto p join titular t on t.id = p.aluno_id
    union all
    select 'avaliacao_fisica', p.id::text, p.solicitada_em, p.status
    from public.wand_solicitacoes_avaliacao_fisica p join titular t on t.id = p.aluno_id
  )
  select p.fonte, p.id, null::text, null::text, p.criada_em, l.lida_em is not null, p.status
  from pedidos p
  left join public.wand_aluno_leituras_notificacoes l on l.destinatario_id = (select auth.uid())
    and l.fonte = p.fonte and l.referencia = p.id
  union all
  select 'legacy', a.id::text, a.titulo, a.destino, a.criada_em, a.lido, null::text
  from wand_legacy.aviso a join titular t on t.id = a.aluno_id
  where a.destinatario = (select auth.uid())
  order by 5 desc nulls last, 1, 2;
$$;
revoke all on function public.wand_aluno_historico_avisos() from public, anon, authenticated, service_role;
grant execute on function public.wand_aluno_historico_avisos() to authenticated;

create function public.wand_aluno_ler_aviso(p_fonte text, p_id text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.wand_aluno_historico_avisos() a
    where a.fonte = p_fonte and a.id = p_id
  ) then return false; end if;

  if p_fonte = 'legacy' then
    perform public.wand_legacy_ler_aviso(p_id::bigint);
  else
    insert into public.wand_aluno_leituras_notificacoes (destinatario_id, fonte, referencia)
    values ((select auth.uid()), p_fonte, p_id)
    on conflict do nothing;
  end if;
  return true;
end;
$$;
revoke all on function public.wand_aluno_ler_aviso(text,text) from public, anon, authenticated, service_role;
grant execute on function public.wand_aluno_ler_aviso(text,text) to authenticated;
