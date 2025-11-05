const axios = require('axios');
const { tradeQueries, logQueries, configQueries } = require('./database');

class TradingStrategy {
  constructor() {
    this.candles = [];
    this.isRunning = false;
    this.currentBalance = 0;
    this.initialBalance = 0;
    this.dailyProfit = 0;
    this.openTrade = null;
    this.lastTradeTime = null;
    this.mode = 'demo'; // 'demo' ou 'real'
  }

  // Calcular SMA (Simple Moving Average)
  calculateSMA(data, period) {
    if (data.length < period) return null;
    const slice = data.slice(-period);
    const sum = slice.reduce((acc, val) => acc + val.close, 0);
    return sum / period;
  }

  // Calcular RSI (Relative Strength Index)
  calculateRSI(data, period = 14) {
    if (data.length < period + 1) return null;

    let gains = 0;
    let losses = 0;

    for (let i = data.length - period; i < data.length; i++) {
      const change = data[i].close - data[i - 1].close;
      if (change > 0) {
        gains += change;
      } else {
        losses -= change;
      }
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));

    return rsi;
  }

  // Analisar estratégia e gerar sinal
  analyzeStrategy() {
    if (this.candles.length < 21) {
      logQueries.create.run('STRATEGY', 'Dados insuficientes', `Candles: ${this.candles.length}/21`);
      return null;
    }

    const sma9 = this.calculateSMA(this.candles, 9);
    const sma21 = this.calculateSMA(this.candles, 21);
    const rsi = this.calculateRSI(this.candles, 14);

    if (!sma9 || !sma21 || !rsi) {
      return null;
    }

    logQueries.create.run('STRATEGY', 'Indicadores calculados', JSON.stringify({
      sma9: sma9.toFixed(4),
      sma21: sma21.toFixed(4),
      rsi: rsi.toFixed(2)
    }));

    let signal = null;

    // Estratégia: SMA9 cruza SMA21 + RSI
    if (sma9 > sma21 && rsi > 50) {
      signal = 'CALL';
      logQueries.create.run('SIGNAL', '🟢 SINAL CALL', `SMA9 > SMA21 (${sma9.toFixed(4)} > ${sma21.toFixed(4)}) e RSI > 50 (${rsi.toFixed(2)})`);
    } else if (sma9 < sma21 && rsi < 50) {
      signal = 'PUT';
      logQueries.create.run('SIGNAL', '🔴 SINAL PUT', `SMA9 < SMA21 (${sma9.toFixed(4)} < ${sma21.toFixed(4)}) e RSI < 50 (${rsi.toFixed(2)})`);
    }

    return signal ? { signal, sma9, sma21, rsi } : null;
  }

  // Verificar se pode abrir nova trade
  canOpenTrade() {
    // Só uma trade aberta por vez
    if (this.openTrade) {
      return false;
    }

    // Rate limiting: 1 trade a cada 2 minutos
    if (this.lastTradeTime) {
      const timeSince = Date.now() - this.lastTradeTime;
      if (timeSince < 2 * 60 * 1000) {
        return false;
      }
    }

    // Verificar stop loss (2% perda)
    if (this.initialBalance > 0) {
      const lossPercent = ((this.initialBalance - this.currentBalance) / this.initialBalance) * 100;
      if (lossPercent >= 2) {
        logQueries.create.run('STOP', '🛑 STOP LOSS ACIONADO', `Perda de ${lossPercent.toFixed(2)}%`);
        this.stop();
        return false;
      }
    }

    // Verificar take profit (5% lucro)
    if (this.initialBalance > 0) {
      const profitPercent = ((this.currentBalance - this.initialBalance) / this.initialBalance) * 100;
      if (profitPercent >= 5) {
        logQueries.create.run('STOP', '✅ TAKE PROFIT ACIONADO', `Lucro de ${profitPercent.toFixed(2)}%`);
        this.stop();
        return false;
      }
    }

    return true;
  }

  // Abrir trade
  async openTrade(signal, indicators) {
    if (!this.canOpenTrade()) {
      return null;
    }

    try {
      const stake = 10; // Lote mínimo (ajustar conforme necessário)
      
      // Registrar trade no banco
      const result = tradeQueries.create.run(
        signal,
        this.candles[this.candles.length - 1].close,
        this.currentBalance,
        indicators.sma9,
        indicators.sma21,
        indicators.rsi,
        this.mode,
        'aberto'
      );

      this.openTrade = {
        id: result.lastInsertRowid,
        tipo: signal,
        entrada: this.candles[this.candles.length - 1].close,
        stake: stake,
        openTime: Date.now()
      };

      this.lastTradeTime = Date.now();

      logQueries.create.run('TRADE', `Trade aberta: ${signal}`, JSON.stringify({
        id: this.openTrade.id,
        entrada: this.openTrade.entrada,
        stake: stake,
        sma9: indicators.sma9.toFixed(4),
        sma21: indicators.sma21.toFixed(4),
        rsi: indicators.rsi.toFixed(2)
      }));

      // Criar backup automático
      this.createBackup();

      return this.openTrade;
    } catch (error) {
      logQueries.create.run('ERROR', 'Erro ao abrir trade', error.message);
      return null;
    }
  }

  // Fechar trade (simulado - aguardando integração Deriv)
  async closeTrade(profit) {
    if (!this.openTrade) return;

    try {
      const saida = this.candles[this.candles.length - 1].close;
      const lucro = profit || (Math.random() > 0.5 ? this.openTrade.stake * 0.85 : -this.openTrade.stake);
      const saldoDepois = this.currentBalance + lucro;

      tradeQueries.update.run(
        saida,
        lucro,
        saldoDepois,
        'fechado',
        this.openTrade.id
      );

      this.currentBalance = saldoDepois;
      this.dailyProfit += lucro;

      logQueries.create.run('TRADE', `Trade fechada: ${lucro > 0 ? '✅ WIN' : '❌ LOSS'}`, JSON.stringify({
        id: this.openTrade.id,
        lucro: lucro.toFixed(2),
        saldo: saldoDepois.toFixed(2)
      }));

      this.openTrade = null;
      this.createBackup();
    } catch (error) {
      logQueries.create.run('ERROR', 'Erro ao fechar trade', error.message);
    }
  }

  // Atualizar candles
  updateCandles(newCandles) {
    this.candles = newCandles;
    
    // Manter apenas últimos 50 candles
    if (this.candles.length > 50) {
      this.candles = this.candles.slice(-50);
    }
  }

  // Criar backup automático
  createBackup() {
    const fs = require('fs');
    const path = require('path');
    
    try {
      const backupDir = path.join(__dirname, '..', 'backup');
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup_${timestamp}.json`;
      const filepath = path.join(backupDir, filename);

      const todayTrades = tradeQueries.getToday.all();
      const todayStats = tradeQueries.getTodayStats.get();

      const backup = {
        timestamp: new Date().toISOString(),
        balance: this.currentBalance,
        dailyProfit: this.dailyProfit,
        mode: this.mode,
        stats: todayStats,
        trades: todayTrades
      };

      fs.writeFileSync(filepath, JSON.stringify(backup, null, 2));
      
      // Limpar backups antigos (manter últimos 24)
      const files = fs.readdirSync(backupDir)
        .filter(f => f.startsWith('backup_'))
        .sort()
        .reverse();
      
      files.slice(24).forEach(f => {
        fs.unlinkSync(path.join(backupDir, f));
      });

    } catch (error) {
      logQueries.create.run('ERROR', 'Erro ao criar backup', error.message);
    }
  }

  // Iniciar estratégia
  start() {
    this.isRunning = true;
    this.initialBalance = this.currentBalance;
    logQueries.create.run('SYSTEM', '🚀 Bot iniciado', `Modo: ${this.mode}, Saldo: ${this.currentBalance}`);
  }

  // Parar estratégia
  stop() {
    this.isRunning = false;
    logQueries.create.run('SYSTEM', '⏸️ Bot pausado', `Lucro do dia: ${this.dailyProfit.toFixed(2)}`);
  }

  // Status da estratégia
  getStatus() {
    const stats = tradeQueries.getTodayStats.get();
    
    return {
      isRunning: this.isRunning,
      mode: this.mode,
      balance: this.currentBalance,
      initialBalance: this.initialBalance,
      dailyProfit: this.dailyProfit,
      openTrade: this.openTrade,
      stats: stats,
      lastUpdate: new Date().toISOString()
    };
  }
}

module.exports = TradingStrategy;
