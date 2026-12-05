create table public.wand_agenda_config (
  profissional uuid primary key references auth.users(id),
  fuso text not null default 'America/Sao_Paulo'
);
create table public.wand_agenda_locais (
  id uuid primary key default gen_random_uuid(),
  profissional uuid not null references auth.users(id),
  nome text not null check (length(btrim(nome)) between 1 and 100),
  tipo text not null check(tipo in ('academia','condominio','residencia','externo','online','outro')),
  endereco text check(length(endereco)<=300),
  observacoes text check(length(observacoes)<=500),
  cor text not null check(cor ~ '^#[a-fA-F0-9]{6}$'),
  ativo boolean not null default true,
  unique(profissional,id)
);
create table public.wand_agenda_regras (
  id uuid primary key default gen_random_uuid(),
  serie uuid not null,
  profissional uuid not null references auth.users(id),
  local_id uuid,
  tipo text not null check(tipo in ('atendimento','bloqueio','disponibilidade')),
  titulo text not null check(length(btrim(titulo)) between 1 and 120),
  modalidade text check(length(modalidade)<=150),
  inicio date not null,
  fim date check(fim>=inicio),
  hora time not null,
  termina time not null check(termina>hora and termina<='24:00'),
  contratos uuid[] not null default '{}',
  importacao uuid references public.wand_propostas(id),
  situacao text not null default 'programado' check(situacao in ('programado','cancelado','realizado')),
  google_calendario text,
  google_evento text,
  foreign key(profissional,local_id) references public.wand_agenda_locais(profissional,id)
);
create index wand_agenda_periodo_idx on public.wand_agenda_regras(profissional,inicio,fim);
create index wand_agenda_serie_idx on public.wand_agenda_regras(profissional,serie);
create table public.wand_agenda_importacoes (
  profissional uuid not null references auth.users(id),
  contrato uuid not null references public.wand_propostas(id),
  serie uuid not null,
  primary key(profissional,contrato)
);
create table public.wand_agenda_historico (
  id uuid primary key default gen_random_uuid(),
  profissional uuid not null references auth.users(id),
  regra uuid not null,
  registrada_em timestamptz not null default now(),
  anterior jsonb,
  atual jsonb
);

create function public.wand_agenda_profissional() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;
revoke all on function public.wand_agenda_profissional() from public,anon,authenticated,service_role;
grant execute on function public.wand_agenda_profissional() to authenticated;

do $$
declare t text;
begin
 foreach t in array array['wand_agenda_config','wand_agenda_locais','wand_agenda_regras','wand_agenda_importacoes','wand_agenda_historico'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy agenda_titular on public.%I for select to authenticated using (profissional=(select auth.uid()) and (select public.wand_agenda_profissional()))',t);
 end loop;
end;
$$;

create function public.wand_agenda_local(p_id uuid,p_nome text,p_tipo text,p_endereco text,p_observacoes text,p_cor text,p_ativo boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare resultado uuid;
begin
 if not public.wand_agenda_profissional() then raise exception 'Acesso restrito ao WandCoach' using errcode='42501'; end if;
 if p_id is null then
  insert into public.wand_agenda_locais(profissional,nome,tipo,endereco,observacoes,cor,ativo)
    values(auth.uid(),btrim(p_nome),p_tipo,p_endereco,p_observacoes,p_cor,p_ativo) returning id into resultado;
 else
  update public.wand_agenda_locais set nome=btrim(p_nome),tipo=p_tipo,endereco=p_endereco,observacoes=p_observacoes,cor=p_cor,ativo=p_ativo
    where id=p_id and profissional=auth.uid() returning id into resultado;
  if not found then raise exception 'Local indisponível' using errcode='42501'; end if;
 end if;
 return resultado;
end;
$$;

create function public.wand_agenda_fuso(p_fuso text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.wand_agenda_profissional() then raise exception 'Acesso restrito ao WandCoach' using errcode='42501'; end if;
 if not exists(select from pg_catalog.pg_timezone_names where name=p_fuso) then raise exception 'Fuso desconhecido'; end if;
 perform pg_advisory_xact_lock(hashtextextended('agenda:'||auth.uid()::text,0));
 if p_fuso is distinct from coalesce((select fuso from public.wand_agenda_config where profissional=auth.uid()),'America/Sao_Paulo')
  and exists(select from public.wand_agenda_regras where profissional=auth.uid()) then
  raise exception 'O fuso da agenda em uso precisa ser mantido para preservar seus horários';
 end if;
 insert into public.wand_agenda_config(profissional,fuso) values(auth.uid(),p_fuso)
 on conflict(profissional) do update set fuso=excluded.fuso;
end;
$$;

create function public.wand_agenda_contratos()
returns table(id uuid,aluno_id bigint,nome text,modalidade text,plano text,frequencia integer,duracao integer,condicoes text,descricao text,importado boolean)
language sql stable security definer set search_path='' as $$
 select p.id,p.aluno_id,a.nome_completo,p.modalidade,p.plano,o.frequencia,o.duracao_minutos,
   o.condicoes,p.descricao,exists(select from public.wand_agenda_importacoes i where i.profissional=p.criado_por and i.contrato=p.id)
 from public.wand_propostas p join public.wand_ativacoes_contrato v on v.proposta_id=p.id
 join public.alunos a on a.id=p.aluno_id
 left join public.wand_orcamentos o on o.proposta_id=p.id and o.status='aceito'
 where p.criado_por=auth.uid() and p.status='aceita' and lower(coalesce(a."Status",''))='ativo'
 and public.wand_agenda_profissional();
$$;

create function public.wand_agenda_auditar()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.wand_agenda_historico(profissional,regra,anterior,atual)
 values(new.profissional,new.id,case when tg_op='UPDATE' then to_jsonb(old) end,to_jsonb(new));
 return new;
end;
$$;
revoke all on function public.wand_agenda_auditar() from public,anon,authenticated,service_role;
create trigger wand_agenda_auditoria after insert or update on public.wand_agenda_regras
for each row execute function public.wand_agenda_auditar();

create function public.wand_agenda_gravar(p_serie uuid,p_tipo text,p_titulo text,p_modalidade text,p_local uuid,
 p_contratos uuid[],p_importacao uuid,p_horarios jsonb,p_editar uuid default null,p_escopo text default null,p_ocorrencia date default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare dono uuid:=auth.uid(); hoje date; horaAtual time; item record; anterior public.wand_agenda_regras%rowtype; primeiro date; limite date;
begin
 if not public.wand_agenda_profissional() then raise exception 'Acesso restrito ao WandCoach' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('agenda:'||dono::text,0));
 hoje:=(now() at time zone coalesce((select fuso from public.wand_agenda_config where profissional=dono),'America/Sao_Paulo'))::date;
 horaAtual:=(now() at time zone coalesce((select fuso from public.wand_agenda_config where profissional=dono),'America/Sao_Paulo'))::time;
 if p_serie is null or jsonb_typeof(p_horarios) is distinct from 'array' or jsonb_array_length(p_horarios) not between 1 and 7 then raise exception 'Informe entre um e sete horários'; end if;
 if p_local is not null and not exists(select from public.wand_agenda_locais where id=p_local and profissional=dono and ativo) then raise exception 'Selecione um local ativo'; end if;
 if p_tipo='atendimento' then
  if coalesce(cardinality(p_contratos),0) not between 1 and 40 or exists(
    select from unnest(p_contratos) x where not exists(select from public.wand_agenda_contratos() c where c.id=x)
  ) or (select count(distinct c.aluno_id) from public.wand_agenda_contratos() c where c.id=any(p_contratos))<>cardinality(p_contratos)
  then raise exception 'Vincule contratos ativos de alunos distintos sob sua responsabilidade'; end if;
 elsif cardinality(p_contratos)>0 or p_importacao is not null then
  raise exception 'Somente atendimentos podem vincular contratos';
 end if;
 if p_importacao is not null then
  if p_editar is not null or not coalesce(p_importacao=any(p_contratos),false) then raise exception 'Importação inválida'; end if;
  insert into public.wand_agenda_importacoes(profissional,contrato,serie) values(dono,p_importacao,p_serie) on conflict do nothing;
  if not found then
   return (select serie from public.wand_agenda_importacoes where profissional=dono and contrato=p_importacao);
  end if;
 end if;
 if p_editar is not null then
  select * into anterior from public.wand_agenda_regras where id=p_editar and profissional=dono and situacao='programado';
  if not found or anterior.serie<>p_serie or anterior.tipo<>p_tipo then raise exception 'Atendimento indisponível'; end if;
  if not coalesce(p_escopo in ('ocorrencia','futuros','serie'),false) or p_ocorrencia is null or p_ocorrencia<hoje or (p_ocorrencia=hoje and anterior.hora<=horaAtual)
    or p_ocorrencia<anterior.inicio or p_ocorrencia>coalesce(anterior.fim,'infinity'::date)
    or extract(dow from p_ocorrencia)<>extract(dow from anterior.inicio) then raise exception 'Escolha uma ocorrência futura válida'; end if;
  if p_escopo='ocorrencia' then
   if jsonb_array_length(p_horarios)<>1 or not exists(select from jsonb_to_recordset(p_horarios) x(inicio date,fim date) where x.inicio=x.fim)
   then raise exception 'Edite um único dia neste modo'; end if;
   if p_ocorrencia<coalesce(anterior.fim,'infinity'::date) and p_ocorrencia+7<=coalesce(anterior.fim,'infinity'::date) then
    insert into public.wand_agenda_regras(serie,profissional,local_id,tipo,titulo,modalidade,inicio,fim,hora,termina,contratos,importacao)
     values(anterior.serie,dono,anterior.local_id,anterior.tipo,anterior.titulo,anterior.modalidade,
     p_ocorrencia+7,anterior.fim,anterior.hora,anterior.termina,anterior.contratos,anterior.importacao);
   end if;
   update public.wand_agenda_regras set
    fim=case when inicio<p_ocorrencia then p_ocorrencia-1 else fim end,
    situacao=case when inicio=p_ocorrencia then 'cancelado' else situacao end where id=anterior.id;
  else
   limite:=case when p_escopo='serie' then hoje else p_ocorrencia end;
   with alvos as (
    select id,case when limite=hoje and hora<=horaAtual then limite+1 else limite end as corte
    from public.wand_agenda_regras where profissional=dono and serie=p_serie and situacao='programado'
   )
   update public.wand_agenda_regras r set fim=case when inicio<a.corte then a.corte-1 else fim end,
     situacao=case when inicio>=a.corte then 'cancelado' else situacao end
   from alvos a where r.id=a.id and (r.fim is null or r.fim>=a.corte);
  end if;
 elsif exists(select from public.wand_agenda_regras where profissional=dono and serie=p_serie) then
  raise exception 'Esta gravação já existe. Abra a agenda para conferir';
 end if;
 for item in select * from jsonb_to_recordset(p_horarios) x(inicio date,fim date,hora time,termina time) loop
  primeiro:=item.inicio;
  if primeiro is null or primeiro<coalesce(limite,hoje) or item.hora is null or item.termina is null
    or (primeiro=hoje and item.hora<=horaAtual) or item.termina<=item.hora or (item.fim is not null and item.fim<primeiro) then
    raise exception 'Confira a data e os horários de início e fim';
  end if;
  if p_tipo<>'disponibilidade' and exists(
    select from public.wand_agenda_regras r where r.profissional=dono and r.situacao<>'cancelado'
      and r.tipo<>'disponibilidade' and extract(dow from r.inicio)=extract(dow from primeiro)
      and greatest(r.inicio,primeiro)<=least(coalesce(r.fim,'infinity'::date),coalesce(item.fim,'infinity'::date))
      and r.hora<item.termina and r.termina>item.hora
  ) then raise exception 'Este horário cruza um atendimento ou bloqueio. Escolha outro horário'; end if;
  insert into public.wand_agenda_regras(serie,profissional,local_id,tipo,titulo,modalidade,inicio,fim,hora,termina,contratos,importacao)
   values(p_serie,dono,p_local,p_tipo,p_titulo,p_modalidade,primeiro,item.fim,item.hora,item.termina,p_contratos,coalesce(p_importacao,anterior.importacao));
 end loop;
 return p_serie;
end;
$$;

revoke all on function public.wand_agenda_local(uuid,text,text,text,text,text,boolean),
 public.wand_agenda_fuso(text),public.wand_agenda_contratos(),
 public.wand_agenda_gravar(uuid,text,text,text,uuid,uuid[],uuid,jsonb,uuid,text,date)
 from public,anon,authenticated,service_role;
grant execute on function public.wand_agenda_local(uuid,text,text,text,text,text,boolean),
 public.wand_agenda_fuso(text),public.wand_agenda_contratos(),
 public.wand_agenda_gravar(uuid,text,text,text,uuid,uuid[],uuid,jsonb,uuid,text,date) to authenticated;
