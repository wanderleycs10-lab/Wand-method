-- Fila apenas para avisos novos já suportados pelas duas centrais.
-- Não se instala cron nem se envia uma mensagem nesta migração.
create table public.wand_fila_push_avisos (
  aviso_id uuid primary key references public.wand_notificacoes_internas(id) on delete cascade,
  perfil text not null check (perfil in ('coach', 'aluno')),
  criada_em timestamptz not null default now(),
  processar_em timestamptz not null default now(),
  estado text not null default 'pendente' check (estado in ('pendente', 'aceita', 'falhou', 'ignorada')),
  tentativas integer not null default 0 check (tentativas >= 0)
);

create index wand_fila_push_avisos_pendentes
  on public.wand_fila_push_avisos (processar_em, aviso_id) where estado = 'pendente';

alter table public.wand_fila_push_avisos enable row level security;
revoke all on public.wand_fila_push_avisos from public, anon, authenticated, service_role;
grant select, update on public.wand_fila_push_avisos to service_role;

create function public.wand_enfileirar_push_aviso()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare perfil_destino text;
begin
  if new.lida_em is not null or new.atendida_em is not null then return new; end if;

  case new.tipo
    when 'fotografia_concluida', 'fotografia_autorizada', 'treino_interrompido', 'solicitacao_ajuste' then
      perfil_destino := 'coach';
    when 'parecer_postural_publicado', 'solicitacao_ciclo', 'adaptacao_aprovada', 'adaptacao_programada' then
      perfil_destino := 'aluno';
    else
      return new;
  end case;

  if not exists (
    select 1 from public.profiles p
    where p.id = new.destinatario_id
      and ((perfil_destino = 'coach' and p.role::text = 'admin')
        or (perfil_destino = 'aluno' and p.role::text = 'aluno'))
  ) then return new; end if;

  insert into public.wand_fila_push_avisos (aviso_id, perfil)
  values (new.id, perfil_destino) on conflict (aviso_id) do nothing;
  return new;
end;
$$;

revoke all on function public.wand_enfileirar_push_aviso() from public, anon, authenticated, service_role;
create trigger wand_enfileirar_push_aviso
after insert on public.wand_notificacoes_internas
for each row execute function public.wand_enfileirar_push_aviso();
