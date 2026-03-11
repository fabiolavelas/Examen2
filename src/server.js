const express = require('express');
const bcrypt = require('bcryptjs');
const { port } = require('./config');
const { initDb, findUserByUsername } = require('./db');
const { publishUserRegisterEvent } = require('./rabbitmq');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'username y password son obligatorios'
      });
    }

    const existingUser = await findUserByUsername(username);
    if (existingUser) {
      return res.status(409).json({
        error: 'El usuario ya existe'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await publishUserRegisterEvent({ username, passwordHash });

    return res.status(202).json({
      message: 'Usuario encolado para registro'
    });
  } catch (error) {
    console.error('Error en /register:', error.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

app.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: 'username y password son obligatorios'
      });
    }

    const user = await findUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    return res.status(200).json({
      message: 'Login exitoso',
      user: {
        id: user.id,
        username: user.username,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    console.error('Error en /login:', error.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
});

async function startServer() {
  await initDb();

  app.listen(port, () => {
    console.log(`API escuchando en http://localhost:${port}`);
  });
}

startServer().catch((error) => {
  console.error('No se pudo iniciar la API:', error.message);
  process.exit(1);
});
