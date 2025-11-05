const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { createUser, verifyLogin, authenticateToken } = require('./auth');
const { encrypt, decrypt, apiKeyQueries, tradeQueries, logQueries, configQueries } = require('./database');
const TradingStrategy = require('./strategy');

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(cors());
app.use(express.json());

// Instância da estratégia
const strategy = new TradingStrategy();

// Simulação de candles (substituir por Deriv API real)
let candleSimulation = null;

function startCandleSimulation() {
  if (candleSimulation) clearInterval(candleSimulation);
  
  candleSimulation = setInterval(() => {
    if (!strategy.isRunning) return;

    // Gerar candle aleatório (substituir por dados reais da Deriv)
    const lastCandle = strategy.candles.length > 0 
      ? strategy.candles[strategy.candles.length - 1] 
      : { close: 1.1000 };
    
    const volatility = 0.0005;
    const change = (Math.random() - 0.5) * volatility;
    const newClose = lastCandle.close + change;

    const newCandle = {
      time: Date.now(),
      open: lastCandle.close,
      high: Math.max(lastCandle.close, newClose) + Math.random() * volatility * 0.5,
      low: Math.min(lastCandle.close, newClose) - Math.random() * volatility * 0.5,
      close: newClose
    };

    strategy.candles.push(newCandle);

    // Analisar estratégia
    const analysis = strategy.analyzeStrategy();
    
    if (analysis && strategy.canOpenTrade()) {
      strategy.openTrade(analysis.signal, analysis);
      
      // Simular fechamento após 5 minutos
      setTimeout(() => {
        const profit = Math.random() > 0.45 ? 8.5 : -10; // 55% win rate
        strategy.closeTrade(profit);
      }, 5 * 60 * 1000);
    }
  }, 30000); // Poll a cada 30 segundos
}

// ========== ROTAS DE AUTENTICAÇÃO ==========

// Registrar novo usuário
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username e password são obrigatórios' });
    }

    const user = await createUser(username, password);
    res.json({ success: true, user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username e password são obrigatórios' });
    }

    const result = await verifyLogin(username, password);
    
    if (!result) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    res.json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROTAS DE API KEYS ==========

// Salvar/Atualizar API keys
app.post('/api/keys', authenticateToken, async (req, res) => {
  try {
    const { apiKey, appId } = req.body;
    const userId = req.user.id;

    if (!apiKey || !appId) {
      return res.status(400).json({ error: 'API key e App ID são obrigatórios' });
    }

    const encryptedApiKey = encrypt(apiKey);
    const encryptedAppId = encrypt(appId);

    const existing = apiKeyQueries.getByUserId.get(userId);
    
    if (existing) {
      apiKeyQueries.update.run(encryptedApiKey, encryptedAppId, userId);
    } else {
      apiKeyQueries.save.run(userId, encryptedApiKey, encryptedAppId);
    }

    logQueries.create.run('CONFIG', 'API keys atualizadas', `Usuário: ${req.user.username}`);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Verificar se API keys existem
app.get('/api/keys/check', authenticateToken, (req, res) => {
  try {
    const keys = apiKeyQueries.getByUserId.get(req.user.id);
    res.json({ hasKeys: !!keys });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROTAS DO BOT ==========

// Status do bot
app.get('/api/status', authenticateToken, (req, res) => {
  try {
    const status = strategy.getStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Iniciar bot
app.post('/api/bot/start', authenticateToken, (req, res) => {
  try {
    const { mode, balance } = req.body;
    
    if (!mode || !balance) {
      return res.status(400).json({ error: 'Modo e saldo inicial são obrigatórios' });
    }

    strategy.mode = mode;
    strategy.currentBalance = parseFloat(balance);
    strategy.initialBalance = parseFloat(balance);
    strategy.dailyProfit = 0;
    strategy.start();
    
    startCandleSimulation();
    
    res.json({ success: true, status: strategy.getStatus() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Parar bot
app.post('/api/bot/stop', authenticateToken, (req, res) => {
  try {
    strategy.stop();
    
    if (candleSimulation) {
      clearInterval(candleSimulation);
      candleSimulation = null;
    }
    
    res.json({ success: true, status: strategy.getStatus() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obter candles atuais
app.get('/api/candles', authenticateToken, (req, res) => {
  try {
    res.json({ candles: strategy.candles });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROTAS DE TRADES ==========

// Listar trades
app.get('/api/trades', authenticateToken, (req, res) => {
  try {
    const trades = tradeQueries.getAll.all();
    res.json({ trades });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Trades de hoje
app.get('/api/trades/today', authenticateToken, (req, res) => {
  try {
    const trades = tradeQueries.getToday.all();
    const stats = tradeQueries.getTodayStats.get();
    res.json({ trades, stats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROTAS DE LOGS ==========

// Logs recentes
app.get('/api/logs', authenticateToken, (req, res) => {
  try {
    const logs = logQueries.getRecent.all();
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== ROTAS DE CONFIG ==========

// Salvar configuração
app.post('/api/config', authenticateToken, (req, res) => {
  try {
    const { key, value } = req.body;
    configQueries.set.run(key, value);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Obter configuração
app.get('/api/config/:key', authenticateToken, (req, res) => {
  try {
    const result = configQueries.get.get(req.params.key);
    res.json({ value: result ? result.valor : null });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Servir frontend em produção
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Binary Pulse Server rodando na porta ${PORT}`);
  console.log(`📊 Modo: ${process.env.NODE_ENV || 'development'}`);
  logQueries.create.run('SYSTEM', 'Servidor iniciado', `Porta: ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('📴 Desligando servidor...');
  strategy.stop();
  if (candleSimulation) clearInterval(candleSimulation);
  process.exit(0);
});
