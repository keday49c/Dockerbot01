const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'database.db');
const db = new Database(DB_PATH);

// Chave para criptografia AES-256 (em produção, use variável de ambiente)
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32);
const ALGORITHM = 'aes-256-cbc';

// Funções de criptografia
function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(text) {
  const parts = text.split(':');
  const iv = Buffer.from(parts.shift(), 'hex');
  const encrypted = parts.join(':');
  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Criar tabelas
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    api_key_encrypted TEXT NOT NULL,
    app_id_encrypted TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS trades (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL,
    entrada REAL NOT NULL,
    saida REAL,
    lucro REAL,
    saldo_antes REAL NOT NULL,
    saldo_depois REAL,
    sma9 REAL,
    sma21 REAL,
    rsi REAL,
    contract_id TEXT,
    modo TEXT DEFAULT 'demo',
    status TEXT DEFAULT 'aberto',
    data DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    detalhes TEXT,
    data DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS config (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    chave TEXT UNIQUE NOT NULL,
    valor TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Índices para performance
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_trades_data ON trades(data);
  CREATE INDEX IF NOT EXISTS idx_trades_status ON trades(status);
  CREATE INDEX IF NOT EXISTS idx_logs_data ON logs(data);
`);

// Funções de usuário
const userQueries = {
  create: db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)'),
  findByUsername: db.prepare('SELECT * FROM users WHERE username = ?'),
  findById: db.prepare('SELECT * FROM users WHERE id = ?')
};

// Funções de API keys
const apiKeyQueries = {
  save: db.prepare('INSERT INTO api_keys (user_id, api_key_encrypted, app_id_encrypted) VALUES (?, ?, ?)'),
  getByUserId: db.prepare('SELECT * FROM api_keys WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'),
  update: db.prepare('UPDATE api_keys SET api_key_encrypted = ?, app_id_encrypted = ? WHERE user_id = ?')
};

// Funções de trades
const tradeQueries = {
  create: db.prepare(`
    INSERT INTO trades (tipo, entrada, saldo_antes, sma9, sma21, rsi, modo, status) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),
  update: db.prepare('UPDATE trades SET saida = ?, lucro = ?, saldo_depois = ?, status = ? WHERE id = ?'),
  getAll: db.prepare('SELECT * FROM trades ORDER BY data DESC LIMIT 100'),
  getOpen: db.prepare('SELECT * FROM trades WHERE status = ? ORDER BY data DESC'),
  getToday: db.prepare(`
    SELECT * FROM trades 
    WHERE DATE(data) = DATE('now') 
    ORDER BY data DESC
  `),
  getTodayStats: db.prepare(`
    SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN lucro > 0 THEN 1 ELSE 0 END) as wins,
      SUM(CASE WHEN lucro < 0 THEN 1 ELSE 0 END) as losses,
      SUM(lucro) as lucro_total,
      MIN(saldo_antes) as saldo_inicial
    FROM trades 
    WHERE DATE(data) = DATE('now')
  `)
};

// Funções de logs
const logQueries = {
  create: db.prepare('INSERT INTO logs (tipo, mensagem, detalhes) VALUES (?, ?, ?)'),
  getRecent: db.prepare('SELECT * FROM logs ORDER BY data DESC LIMIT 50')
};

// Funções de config
const configQueries = {
  set: db.prepare('INSERT OR REPLACE INTO config (chave, valor, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)'),
  get: db.prepare('SELECT valor FROM config WHERE chave = ?'),
  getAll: db.prepare('SELECT * FROM config')
};

module.exports = {
  db,
  encrypt,
  decrypt,
  userQueries,
  apiKeyQueries,
  tradeQueries,
  logQueries,
  configQueries
};
