export function somarDias(dia, dias) {
  const data=new Date(dia+'T00:00:00Z');
  data.setUTCDate(data.getUTCDate()+dias);
  return data.toISOString().slice(0,10);
}
export const diaSemana = dia => new Date(dia+'T00:00:00Z').getUTCDay();
export const dataValida = dia => /^\d{4}-\d{2}-\d{2}$/.test(dia || '') &&
  Number.isFinite(Date.parse(dia+'T00:00:00Z')) && somarDias(dia,0)===dia;
export function intervalo(dia, vista) {
  if (vista==='semana') {
    const inicio=somarDias(dia,-((diaSemana(dia)+6)%7));
    return [inicio,somarDias(inicio,6)];
  }
  if (vista==='mes') {
    const inicio=dia.slice(0,7)+'-01';
    const [ano,mes]=inicio.split('-').map(Number);
    return [inicio,new Date(Date.UTC(ano,mes,0)).toISOString().slice(0,10)];
  }
  return [dia,dia];
}
export function moverPeriodo(dia, vista, delta) {
  if (vista!=='mes') return somarDias(dia,(vista==='semana'?7:1)*delta);
  const [ano,mes]=dia.split('-').map(Number);
  return new Date(Date.UTC(ano,mes-1+delta,1)).toISOString().slice(0,10);
}
export function ocorre(regra,dia) {
  return dia>=regra.inicio && (!regra.fim||dia<=regra.fim) && diaSemana(dia)===diaSemana(regra.inicio);
}
export function horaFinal(hora, minutos) {
  const [h,m]=hora.split(':').map(Number);
  const total=h*60+m+Number(minutos);
  if (!hora || !Number.isInteger(total) || total>1440 || total<=h*60+m) return '';
  return [Math.floor(total/60),total%60].map(x=>String(x).padStart(2,'0')).join(':');
}
