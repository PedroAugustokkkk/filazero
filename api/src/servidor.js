import { ARQUIVO_ESTADO, PORTA } from './config.js';
import { carregarEstado, criarPersistencia } from './estado.js';
import { criarApp } from './app.js';
import { Notificador } from './notificacoes.js';

const agora = () => new Date();
const estado = carregarEstado(ARQUIVO_ESTADO, agora);
const persistencia = criarPersistencia(ARQUIVO_ESTADO);
const notificador = new Notificador({
  publica: process.env.VAPID_PUBLICA,
  privada: process.env.VAPID_PRIVADA,
  contato: process.env.VAPID_CONTATO,
});
const app = criarApp({ estado, agora, aoSalvar: persistencia.salvar, notificador });

setInterval(app.locals.conferirVirada, 60000).unref();

const servidor = app.listen(PORTA, () => {
  console.log(`FilaZero API ouvindo em http://localhost:${PORTA} (dia ${estado.dia}, ${estado.senhas.length} senhas carregadas)`);
});

function encerrar() {
  persistencia.salvarAgora(estado);
  app.locals.barramento.fechar();
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
