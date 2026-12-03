create table public.wand_envios_contrato (
  proposta_id uuid primary key references public.wand_propostas(id) on delete cascade,
  reservado_em timestamptz not null default now()
);
alter table public.wand_envios_contrato enable row level security;
revoke all on public.wand_envios_contrato from public,anon,authenticated,service_role;
grant select,delete on public.wand_envios_contrato to service_role;

create function public.wand_reservar_envio_contrato(p_id uuid)
returns text language plpgsql security definer set search_path = ''
as $$
declare proposta public.wand_propostas%rowtype;
begin
  select * into proposta from public.wand_propostas where id=p_id for update;
  if not found or proposta.status<>'enviada' then return 'indisponivel'; end if;
  if proposta.email_enviado_em is not null then return 'confirmado'; end if;
  insert into public.wand_envios_contrato(proposta_id) values(p_id) on conflict do nothing;
  if found then return 'reservado'; end if;
  return 'em_conferencia';
end;
$$;
revoke all on function public.wand_reservar_envio_contrato(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_reservar_envio_contrato(uuid) to service_role;

create function public.wand_coach_revisao_contrato(p_id uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('id',id,'aluno_id',aluno_id,'documento_texto',documento_texto,
    'versao_contrato',versao_contrato,'email_enviado_em',email_enviado_em,'status',status)
  from public.wand_propostas
  where id=p_id and criado_por=auth.uid() and public.wand_contrato_admin();
$$;
revoke all on function public.wand_coach_revisao_contrato(uuid) from public,anon,authenticated,service_role;
grant execute on function public.wand_coach_revisao_contrato(uuid) to authenticated;
