const { initDb, findUserByUsername, insertUser } = require('./db');
const { consumeUserRegisterEvents } = require('./rabbitmq');
const fs = require('fs/promises');
const path = require('path');

const txtLogPath = path.join(__dirname, '..', 'data', 'consumer-events.txt');

async function appendTxtLog(line) {
  await fs.mkdir(path.dirname(txtLogPath), { recursive: true });
  await fs.appendFile(txtLogPath, `${line}\n`, 'utf8');
}

async function processRegister(payload) {
  const { username, passwordHash } = payload;
  const processedAt = new Date().toISOString();

  if (!username || !passwordHash) {
    await appendTxtLog(`[${processedAt}] ERROR mensaje invalido: ${JSON.stringify(payload)}`);
    throw new Error('Mensaje inválido: faltan username o passwordHash');
  }

  const existingUser = await findUserByUsername(username);
  if (existingUser) {
    await appendTxtLog(`[${processedAt}] OMITIDO username=${username} motivo=usuario_existente`);
    console.log(`Usuario ${username} ya existe, se omite.`);
    return;
  }

  const user = await insertUser(username, passwordHash);
  await appendTxtLog(`[${processedAt}] REGISTRADO id=${user.id} username=${user.username}`);
  console.log(`Usuario registrado en DB: ${user.username} (id=${user.id})`);
}

async function startWorker() {
  await initDb();
  await consumeUserRegisterEvents(processRegister);
  console.log('Worker escuchando eventos de registro en RabbitMQ...');
}

startWorker().catch((error) => {
  console.error('No se pudo iniciar el worker:', error.message);
  process.exit(1);
});
