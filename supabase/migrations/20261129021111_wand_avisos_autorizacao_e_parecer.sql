-- Preserve os tipos existentes em cada ambiente.
do $$
declare regra text;
begin
  select pg_get_expr(conbin, conrelid) into strict regra
  from pg_constraint
  where conrelid = 'public.wand_notificacoes_internas'::regclass
    and conname = 'wand_notificacoes_internas_tipo_check';
  alter table public.wand_notificacoes_internas drop constraint wand_notificacoes_internas_tipo_check;
  execute format(
    'alter table public.wand_notificacoes_internas add constraint wand_notificacoes_internas_tipo_check check ((%s) or tipo in (%L,%L))',
    regra, 'fotografia_autorizada', 'parecer_postural_publicado'
  );
end $$;

create function public.wand_notificar_autorizacao_fotografica()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'pendente' and new.status = 'autorizada' then
    insert into public.wand_notificacoes_internas (destinatario_id, aluno_id, tipo, titulo)
    values (new.solicitado_por, new.aluno_id, 'fotografia_autorizada', 'Avaliação fotográfica autorizada');
  end if;
  return new;
end;
$$;
revoke all on function public.wand_notificar_autorizacao_fotografica() from public, anon, authenticated, service_role;

create trigger wand_notificar_autorizacao_fotografica
after update of status on public.wand_pedidos_autorizacao_foto
for each row execute function public.wand_notificar_autorizacao_fotografica();

create function public.wand_notificar_parecer_postural()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'publicado' then return new; end if;
  if tg_op = 'UPDATE' then
    if old.status = 'publicado' then return new; end if;
  end if;
  insert into public.wand_notificacoes_internas (destinatario_id, aluno_id, tipo, referencia_id, titulo)
  select a.user_id, new.aluno_id, 'parecer_postural_publicado', new.id, 'Parecer postural publicado'
  from public.alunos a where a.id = new.aluno_id and a.user_id is not null;
  return new;
end;
$$;
revoke all on function public.wand_notificar_parecer_postural() from public, anon, authenticated, service_role;

create trigger wand_notificar_parecer_postural
after insert or update of status on public.wand_avaliacoes_posturais
for each row execute function public.wand_notificar_parecer_postural();
