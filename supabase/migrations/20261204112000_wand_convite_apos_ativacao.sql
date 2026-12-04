create table public.wand_envios_convite_ativado (
  proposta_id uuid primary key references public.wand_propostas(id),
  reservado_em timestamptz not null default now()
);
alter table public.wand_envios_convite_ativado enable row level security;
revoke all on public.wand_envios_convite_ativado from public, anon, authenticated, service_role;

create function public.wand_reservar_convite_ativado(p_id uuid, p_treinador uuid, p_reservar boolean default true)
returns text language plpgsql security definer set search_path = ''
as $$
declare ficha bigint;
begin
  select p.aluno_id into ficha from public.wand_propostas p
  join public.wand_pagamentos_contrato pg on pg.proposta_id=p.id
  join public.wand_ativacoes_contrato a on a.proposta_id=p.id
  where p.id=p_id and p.criado_por=p_treinador and p.status='aceita'
  for update of p;
  if not found then return 'indisponivel'; end if;
  if not p_reservar then return 'autorizado'; end if;
  if exists (select from public.wand_convites_acesso where aluno_id=ficha and proposta_id=p_id
    and status in ('enviado','configurado')) then return 'confirmado'; end if;
  insert into public.wand_envios_convite_ativado(proposta_id) values(p_id) on conflict do nothing;
  return case when found then 'reservado' else 'em_conferencia' end;
end;
$$;
revoke all on function public.wand_reservar_convite_ativado(uuid,uuid,boolean) from public, anon, authenticated, service_role;
grant execute on function public.wand_reservar_convite_ativado(uuid,uuid,boolean) to service_role;
