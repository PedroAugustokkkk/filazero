// Os dez temas. As cores de amostra são só para o seletor; as reais estão em temas.css.
export const TEMAS = [
  { id: 'clinica', nome: 'Clínica', amostra: ['#f3f7fa', '#16324f', '#0b7285'] },
  { id: 'contraste', nome: 'Alto contraste', amostra: ['#0a0a0a', '#ffd60a', '#ffffff'] },
  { id: 'banco', nome: 'Banco', amostra: ['#0b1f3a', '#d4af37', '#f1f5f9'] },
  { id: 'publico', nome: 'Serviço público', amostra: ['#ffffff', '#071d41', '#1351b4'] },
  { id: 'aeroporto', nome: 'Aeroporto', amostra: ['#1b1e23', '#ffb000', '#e8e8e8'] },
  { id: 'pastel', nome: 'Pastel', amostra: ['#fdf6f0', '#8e7cc3', '#7fd1b9'] },
  { id: 'industrial', nome: 'Industrial', amostra: ['#2b2d31', '#ffcc00', '#f4f4f4'] },
  { id: 'editorial', nome: 'Editorial', amostra: ['#ffffff', '#111111', '#d8261c'] },
  { id: 'noite', nome: 'Noite', amostra: ['#0f172a', '#38bdf8', '#a78bfa'] },
  { id: 'led', nome: 'LED', amostra: ['#000000', '#ff3b30', '#8a2a25'] },
];

const CHAVE = 'filazero.tema';
const PADRAO = 'clinica';

export function lerTema() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    return TEMAS.some((t) => t.id === salvo) ? salvo : PADRAO;
  } catch {
    return PADRAO;
  }
}

export function aplicarTema(id) {
  if (!TEMAS.some((t) => t.id === id)) id = PADRAO;
  document.documentElement.dataset.tema = id;
  try { localStorage.setItem(CHAVE, id); } catch { /* sem localStorage, fica só na sessão */ }
}

export function iniciarTema() {
  aplicarTema(lerTema());
}
