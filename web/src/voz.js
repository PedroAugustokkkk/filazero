// Chamada por voz no painel. O navegador só deixa tocar som depois de um clique,
// por isso existe o botão "Ativar som".
let somLigado = false;
let audio = null;

const DIGITOS = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];

export function ativarSom() {
  somLigado = true;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  } catch {
    audio = null;
  }
  window.speechSynthesis?.getVoices();
}

export const somEstaLigado = () => somLigado;

function bipe() {
  if (!audio) return;
  const osc = audio.createOscillator();
  const ganho = audio.createGain();
  osc.frequency.value = 880;
  ganho.gain.value = 0.15;
  osc.connect(ganho).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.15);
}

// "CP-007" vira "C P, zero zero sete" para a voz não ler como palavra.
function soletrar(codigo) {
  const [letras = '', numero = ''] = codigo.split('-');
  const l = letras.split('').join(' ');
  const n = numero.split('').map((d) => DIGITOS[Number(d)] ?? d).join(' ');
  return `${l}, ${n}`;
}

export function falarChamada(codigo, guicheNome) {
  if (!somLigado || !window.speechSynthesis) return;
  bipe();
  setTimeout(() => {
    const fala = new SpeechSynthesisUtterance(`Senha ${soletrar(codigo)}, ${guicheNome}`);
    fala.lang = 'pt-BR';
    fala.rate = 0.95;
    const voz = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt-br'))
      || speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (voz) fala.voice = voz;
    speechSynthesis.cancel();
    speechSynthesis.speak(fala);
  }, 250);
}
