CREATE OR REPLACE FUNCTION public.wand_aluno_historico()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_aluno bigint; v_result jsonb;
BEGIN
 v_aluno:=public.wand_aluno_da_conta();
 IF auth.uid() IS NULL OR v_aluno IS NULL THEN RAISE EXCEPTION 'Aluno não autenticado ou sem vínculo'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object(
  'id',ss.id,'treino_id',ss.treino_id,'treino',t.nome,'iniciada_em',ss.iniciada_em,
  'finalizada_em',ss.finalizada_em,'situacao',ss.situacao,
  'modalidade_execucao',ss.modalidade_execucao,
  'motivo_interrupcao',ss.motivo_interrupcao,'observacao_interrupcao',ss.observacao_interrupcao,
  'observacoes',ss.observacoes,
  'series',coalesce((SELECT jsonb_agg(jsonb_build_object(
    'serie_id',se.serie_id,'repeticoes',se.repeticoes_realizadas,'carga',se.carga_realizada_kg,
    'concluida',se.concluida,'observacoes',se.observacoes,
    'exercicio',coalesce(to_jsonb(e)->>'nome',to_jsonb(e)->>'nome_exercicio','Exercício'),
    'numero',sr.numero_serie
  ) ORDER BY te.ordem,sr.numero_serie)
  FROM public.wand_series_executadas se
  JOIN public.wand_treino_series sr ON sr.id=se.serie_id
  JOIN public.wand_treino_exercicios te ON te.id=sr.treino_exercicio_id
  LEFT JOIN public.wand_exercicios e ON e.id=te.exercicio_id
  WHERE se.sessao_id=ss.id),'[]'::jsonb)
 ) ORDER BY ss.iniciada_em DESC),'[]'::jsonb) INTO v_result
 FROM (SELECT * FROM public.wand_sessoes_treino
   WHERE aluno_id=v_aluno AND user_id=auth.uid() ORDER BY iniciada_em DESC LIMIT 100) ss
 JOIN public.wand_treinos t ON t.id=ss.treino_id;
 RETURN v_result;
END $function$;
revoke all on function public.wand_aluno_historico() from public, anon, authenticated, service_role;
grant execute on function public.wand_aluno_historico() to authenticated;
