-- Identifica o WandCoach que realizou a aprovação para o processamento da fila.
alter table public.wand_fila_adesao add column operador_id uuid references auth.users(id) on delete set null;

create or replace function public.wand_enfileirar_adesao()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare evento_adesao text;
begin
  if tg_op = 'INSERT' and new.status = 'pendente' then
    evento_adesao := 'solicitacao_recebida';
  elsif tg_op = 'UPDATE' and old.status in ('pendente', 'em_contato') and new.status = 'aprovada' then
    evento_adesao := 'solicitacao_aprovada';
  else
    return new;
  end if;
  insert into public.wand_fila_adesao (solicitacao_id, evento, operador_id)
  values (new.id, evento_adesao, auth.uid()) on conflict do nothing;
  return new;
end;
$$;

create function public.wand_preparar_convite_adesao_fila(p_solicitacao_id bigint)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare treinador uuid;
begin
  select f.operador_id into treinador from public.wand_fila_adesao f
    join public.profiles p on p.id = f.operador_id and p.role::text = 'admin'
    where f.solicitacao_id = p_solicitacao_id and f.evento = 'solicitacao_aprovada' and f.estado in ('pendente','falhou');
  if treinador is null or not exists (select 1 from public.wand_solicitacoes_cadastro
    where id = p_solicitacao_id and status = 'aprovada' and aluno_id is null for update)
  then return false; end if;
  insert into public.wand_precontratacoes(solicitacao_id, treinador_id, origem)
    values (p_solicitacao_id, treinador, 'aluno') on conflict do nothing;
  if not exists (select 1 from public.wand_precontratacoes where solicitacao_id = p_solicitacao_id
    and treinador_id = treinador and origem = 'aluno') then return false; end if;
  insert into public.wand_links_comerciais(solicitacao_id, finalidade)
    values (p_solicitacao_id, 'preferencias') on conflict do nothing;
  return true;
end;
$$;
revoke all on function public.wand_preparar_convite_adesao_fila(bigint) from public, anon, authenticated, service_role;
grant execute on function public.wand_preparar_convite_adesao_fila(bigint) to service_role;
