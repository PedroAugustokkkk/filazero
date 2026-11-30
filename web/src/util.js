import { useEffect, useState } from 'react';

export const formatarHora = (iso) =>
  (iso ? new Date(iso) : new Date()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const minutosDesde = (iso, agora = Date.now()) => (iso ? (agora - new Date(iso).getTime()) / 60000 : 0);

// "3 min 20 s" para o cronômetro do guichê
export function duracaoCurta(minutos) {
  const total = Math.max(0, Math.round(minutos * 60));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m ? `${m} min ${String(s).padStart(2, '0')} s` : `${s} s`;
}

export const ordinal = (n) => (n == null ? '—' : `${n}º`);

export const TIPO_ROTULO = { normal: 'Normal', prioritaria: 'Prioritária' };
export const STATUS_SENHA = {
  aguardando: 'Aguardando', chamada: 'Chamada', em_atendimento: 'Em atendimento', finalizada: 'Finalizada', ausente: 'Ausente',
};
export const STATUS_GUICHE = { fechado: 'Fechado', livre: 'Livre', chamando: 'Chamando', atendendo: 'Em atendimento' };

// Relógio que re-renderiza a cada `ms`
export function useRelogio(ms = 1000) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return agora;
}
