-- Cada inserção antecede a próxima para permitir a validação da RLS no registro pai.
create or replace function public.wand_duplicar_treino(
  p_treino_id uuid, p_aluno_destino_id bigint, p_nome_novo text
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  copia uuid;
  exercicio public.wand_treino_exercicios%rowtype;
  novo_exercicio uuid;
  grupo text;
  grupos jsonb := '{}'::jsonb;
  configuracao jsonb;
begin
  if not exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin') then
    raise exception 'Acesso exclusivo ao treinador';
  end if;
  if nullif(btrim(p_nome_novo), '') is null then
    raise exception 'Informe o nome do novo treino';
  end if;
  if not exists (select 1 from public.alunos where id = p_aluno_destino_id) then
    raise exception 'Aluno de destino indisponível';
  end if;

  insert into public.wand_treinos
    (aluno_id, treinador_id, nome, objetivo, observacoes, status, validade_inicio, validade_fim)
  select p_aluno_destino_id, t.treinador_id, btrim(p_nome_novo), t.objetivo, t.observacoes,
         'rascunho', t.validade_inicio, t.validade_fim
  from public.wand_treinos t
  where t.id = p_treino_id and t.treinador_id = (select auth.uid())
  returning id into copia;
  if copia is null then
    raise exception 'Treino de origem indisponível';
  end if;

  for exercicio in
    select * from public.wand_treino_exercicios where treino_id = p_treino_id order by ordem, id
  loop
    configuracao := exercicio.configuracao_metodo;
    grupo := nullif(configuracao->>'grupo_prescricao_id', '');
    if grupo is not null then
      if not grupos ? grupo then
        grupos := jsonb_set(grupos, array[grupo], to_jsonb(gen_random_uuid()));
      end if;
      configuracao := jsonb_set(configuracao, '{grupo_prescricao_id}', grupos->grupo);
    end if;
    insert into public.wand_treino_exercicios
      (treino_id, exercicio_id, metodo_id, ordem, observacoes, configuracao_metodo)
    values (copia, exercicio.exercicio_id, exercicio.metodo_id, exercicio.ordem,
            exercicio.observacoes, configuracao)
    returning id into novo_exercicio;

    insert into public.wand_treino_series (
      treino_exercicio_id, numero_serie, repeticoes, carga_kg, descanso_segundos,
      rir, rpe, cadencia, tempo_sob_tensao_segundos, observacoes
    )
    select novo_exercicio, numero_serie, repeticoes, carga_kg, descanso_segundos,
      rir, rpe, cadencia, tempo_sob_tensao_segundos, observacoes
    from public.wand_treino_series where treino_exercicio_id = exercicio.id;
  end loop;

  return copia;
end;
$$;
revoke all on function public.wand_duplicar_treino(uuid,bigint,text) from public, anon, authenticated, service_role;
grant execute on function public.wand_duplicar_treino(uuid,bigint,text) to authenticated;
