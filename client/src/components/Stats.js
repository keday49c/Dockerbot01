import React from 'react';

function Stats({ status }) {
  const stats = status?.stats || {};
  const winRate = stats.total > 0 ? ((stats.wins / stats.total) * 100).toFixed(1) : 0;
  const profitPercent = stats.saldo_inicial > 0 
    ? (((status.balance - stats.saldo_inicial) / stats.saldo_inicial) * 100).toFixed(2)
    : 0;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Saldo Atual */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Saldo Atual</span>
            <span className="text-2xl">💰</span>
          </div>
          <div className="text-3xl font-bold text-white">
            ${status?.balance?.toFixed(2) || '0.00'}
          </div>
          {status?.mode && (
            <div className="mt-2">
              <span className={`badge ${status.mode === 'demo' ? 'badge-info' : 'badge-warning'}`}>
                {status.mode === 'demo' ? '📊 Demo' : '💵 Real'}
              </span>
            </div>
          )}
        </div>

        {/* Lucro do Dia */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Lucro do Dia</span>
            <span className="text-2xl">{profitPercent >= 0 ? '📈' : '📉'}</span>
          </div>
          <div className={`text-3xl font-bold ${profitPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {profitPercent >= 0 ? '+' : ''}{profitPercent}%
          </div>
          <div className="text-sm text-slate-400 mt-1">
            ${(stats.lucro_total || 0).toFixed(2)}
          </div>
        </div>

        {/* Taxa de Acerto */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Taxa de Acerto</span>
            <span className="text-2xl">🎯</span>
          </div>
          <div className="text-3xl font-bold text-blue-400">
            {winRate}%
          </div>
          <div className="text-sm text-slate-400 mt-1">
            <span className="text-green-400">{stats.wins || 0} wins</span>
            {' • '}
            <span className="text-red-400">{stats.losses || 0} losses</span>
          </div>
        </div>

        {/* Trades do Dia */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400 text-sm">Trades Hoje</span>
            <span className="text-2xl">📊</span>
          </div>
          <div className="text-3xl font-bold text-white">
            {stats.total || 0}
          </div>
          {status?.openTrade && (
            <div className="mt-2">
              <span className="badge badge-warning animate-pulse">
                🟡 Trade aberta
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        {/* Take Profit Progress */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-300">Take Profit (5%)</span>
            <span className="text-sm font-semibold text-green-400">
              {Math.min(100, Math.abs(profitPercent / 5 * 100)).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-green-600 to-green-400 h-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.abs(profitPercent / 5 * 100))}%` }}
            ></div>
          </div>
        </div>

        {/* Stop Loss Progress */}
        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-300">Stop Loss (2%)</span>
            <span className="text-sm font-semibold text-red-400">
              {Math.min(100, Math.abs(Math.min(0, profitPercent) / 2 * 100)).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-red-600 to-red-400 h-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.abs(Math.min(0, profitPercent) / 2 * 100))}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Stats;
