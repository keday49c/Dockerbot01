import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Chart from './Chart';
import TradeList from './TradeList';
import Stats from './Stats';
import Logs from './Logs';

function Dashboard({ user, onLogout, apiUrl }) {
  const [status, setStatus] = useState(null);
  const [candles, setCandles] = useState([]);
  const [trades, setTrades] = useState([]);
  const [logs, setLogs] = useState([]);
  const [mode, setMode] = useState('demo');
  const [balance, setBalance] = useState('1000');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStatus();
    fetchCandles();
    fetchTrades();
    fetchLogs();

    const interval = setInterval(() => {
      if (status?.isRunning) {
        fetchStatus();
        fetchCandles();
        fetchTrades();
        fetchLogs();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [status?.isRunning]);

  const fetchStatus = async () => {
    try {
      const response = await axios.get(`${apiUrl}/api/status`);
      setStatus(response.data);
    } catch (error) {
      console.error('Erro ao buscar status:', error);
    }
  };

  const fetchCandles = async () => {
    try {
      const response = await axios.get(`${apiUrl}/api/candles`);
      setCandles(response.data.candles || []);
    } catch (error) {
      console.error('Erro ao buscar candles:', error);
    }
  };

  const fetchTrades = async () => {
    try {
      const response = await axios.get(`${apiUrl}/api/trades/today`);
      setTrades(response.data.trades || []);
    } catch (error) {
      console.error('Erro ao buscar trades:', error);
    }
  };

  const fetchLogs = async () => {
    try {
      const response = await axios.get(`${apiUrl}/api/logs`);
      setLogs(response.data.logs || []);
    } catch (error) {
      console.error('Erro ao buscar logs:', error);
    }
  };

  const handleStart = async () => {
    if (!balance || parseFloat(balance) <= 0) {
      alert('Digite um saldo inicial válido');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${apiUrl}/api/bot/start`, {
        mode,
        balance: parseFloat(balance)
      });
      await fetchStatus();
    } catch (error) {
      alert('Erro ao iniciar bot: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await axios.post(`${apiUrl}/api/bot/stop`);
      await fetchStatus();
    } catch (error) {
      alert('Erro ao parar bot: ' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-blue-500 flex items-center">
              ⚡ Binary Pulse
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Olá, {user?.username} • Bot de Opções Binárias
            </p>
          </div>
          <button
            onClick={onLogout}
            className="btn btn-secondary text-sm"
          >
            🚪 Sair
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Modo
              </label>
              <select
                className="input w-full"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                disabled={status?.isRunning || loading}
              >
                <option value="demo">📊 Simulação (Demo)</option>
                <option value="real">💰 Real (Dinheiro Real)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Saldo Inicial
              </label>
              <input
                type="number"
                className="input w-full"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                disabled={status?.isRunning || loading}
                placeholder="1000"
                min="0"
                step="0.01"
              />
            </div>

            <div className="md:col-span-2 flex items-end gap-4">
              {!status?.isRunning ? (
                <button
                  onClick={handleStart}
                  className="btn btn-success flex-1"
                  disabled={loading}
                >
                  {loading ? 'Iniciando...' : '▶️ Ligar Bot'}
                </button>
              ) : (
                <button
                  onClick={handleStop}
                  className="btn btn-danger flex-1"
                  disabled={loading}
                >
                  {loading ? 'Parando...' : '⏸️ Desligar Bot'}
                </button>
              )}
              
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${status?.isRunning ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
                <span className="text-sm text-slate-400">
                  {status?.isRunning ? 'Rodando' : 'Parado'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      {status && <Stats status={status} />}

      {/* Chart */}
      {candles.length > 0 && <Chart candles={candles} />}

      {/* Trades & Logs */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <TradeList trades={trades} />
        <Logs logs={logs} />
      </div>

      {/* Stop/Take Profit Warning */}
      {status?.isRunning && status.initialBalance > 0 && (
        <div className="max-w-7xl mx-auto mt-6">
          {(() => {
            const lossPercent = ((status.initialBalance - status.balance) / status.initialBalance) * 100;
            const profitPercent = ((status.balance - status.initialBalance) / status.initialBalance) * 100;

            if (lossPercent >= 2) {
              return (
                <div className="card bg-red-500/20 border-red-500">
                  <h3 className="text-xl font-bold text-red-400 mb-2">🛑 STOP LOSS ACIONADO</h3>
                  <p className="text-slate-300">
                    Perda de {lossPercent.toFixed(2)}% atingida. Bot será pausado automaticamente.
                  </p>
                </div>
              );
            }

            if (profitPercent >= 5) {
              return (
                <div className="card bg-green-500/20 border-green-500">
                  <h3 className="text-xl font-bold text-green-400 mb-2">✅ TAKE PROFIT ACIONADO</h3>
                  <p className="text-slate-300">
                    Lucro de {profitPercent.toFixed(2)}% atingido. Bot será pausado automaticamente.
                  </p>
                </div>
              );
            }

            return null;
          })()}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
