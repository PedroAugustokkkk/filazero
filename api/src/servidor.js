import { ARQUIVO_ESTADO, PORTA } from './config.js';
import { carregarEstado, criarPersistencia } from './estado.js';
import { criarApp } from './app.js';

const agora = () => new Date();
const estado = carregarEstado(ARQUIVO_ESTADO, agora);
const persistencia = criarPersistencia(ARQUIVO_ESTADO);
const app = criarApp({ estado, agora, aoSalvar: persistencia.salvar });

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
