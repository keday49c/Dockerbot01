const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { userQueries, logQueries } = require('./database');

const JWT_SECRET = process.env.JWT_SECRET || 'binary-pulse-secret-key-change-in-production';
const SALT_ROUNDS = 10;

// Criar usuário
async function createUser(username, password) {
  try {
    // Validar senha (mínimo 20 caracteres)
    if (password.length < 20) {
      throw new Error('Senha deve ter no mínimo 20 caracteres');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = userQueries.create.run(username, passwordHash);
    
    logQueries.create.run('AUTH', 'Usuário criado', JSON.stringify({ username, id: result.lastInsertRowid }));
    
    return { id: result.lastInsertRowid, username };
  } catch (error) {
    logQueries.create.run('ERROR', 'Erro ao criar usuário', error.message);
    throw error;
  }
}

// Verificar login
async function verifyLogin(username, password) {
  try {
    const user = userQueries.findByUsername.get(username);
    
    if (!user) {
      logQueries.create.run('AUTH', 'Tentativa de login falhou', `Usuário não encontrado: ${username}`);
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    
    if (!isValid) {
      logQueries.create.run('AUTH', 'Tentativa de login falhou', `Senha incorreta para: ${username}`);
      return null;
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    
    logQueries.create.run('AUTH', 'Login realizado', `Usuário: ${username}`);
    
    return { user: { id: user.id, username: user.username }, token };
  } catch (error) {
    logQueries.create.run('ERROR', 'Erro ao verificar login', error.message);
    throw error;
  }
}

// Middleware de autenticação
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token não fornecido' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
}

module.exports = {
  createUser,
  verifyLogin,
  authenticateToken
};
