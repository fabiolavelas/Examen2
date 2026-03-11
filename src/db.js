const mysql = require('mysql2/promise');
const {
  mysqlHost,
  mysqlPort,
  mysqlUser,
  mysqlPassword,
  mysqlDatabase
} = require('./config');

let pool;

async function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: mysqlHost,
      port: mysqlPort,
      user: mysqlUser,
      password: mysqlPassword,
      database: mysqlDatabase,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
  }

  return pool;
}

async function initDb() {
  const dbPool = await getPool();
  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at DATETIME NOT NULL
    )
  `);
}

async function findUserByUsername(username) {
  const dbPool = await getPool();
  const [rows] = await dbPool.execute(
    'SELECT id, username, password_hash, created_at FROM users WHERE username = ?',
    [username]
  );
  return rows[0] || null;
}

async function insertUser(username, passwordHash) {
  const dbPool = await getPool();
  const createdAt = new Date();
  const [result] = await dbPool.execute(
    'INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)',
    [username, passwordHash, createdAt]
  );

  return {
    id: result.insertId,
    username,
    createdAt
  };
}

module.exports = {
  initDb,
  findUserByUsername,
  insertUser
};
