import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function TradeList({ trades }) {
  return (
    <div className="card">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center">
        <span className="mr-2">📋</span>
        Trades de Hoje ({trades.length})
      </h2>

      <div className="space-y-3 max-h-96 overflow-y-auto">
        {trades.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p className="text-4xl mb-2">📊</p>
            <p>Nenhuma trade ainda hoje</p>
            <p className="text-sm mt-1">Aguardando sinais da estratégia...</p>
          </div>
        ) : (
          trades.map((trade) => (
            <div
              key={trade.id}
              className={`p-4 rounded-lg border ${
                trade.status === 'aberto'
                  ? 'bg-yellow-500/10 border-yellow-500/30'
                  : trade.lucro > 0
                  ? 'bg-green-500/10 border-green-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">
                    {trade.tipo === 'CALL' ? '🟢' : '🔴'}
                  </span>
                  <span className="font-bold text-white">
                    {trade.tipo}
                  </span>
                  {trade.status === 'aberto' && (
                    <span className="badge badge-warning text-xs animate-pulse">
                      ABERTO
                    </span>
                  )}
                </div>
                <div className="text-right">
                  {trade.status === 'fechado' && (
                    <div className={`text-lg font-bold ${trade.lucro > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {trade.lucro > 0 ? '+' : ''}{trade.lucro?.toFixed(2)}
                    </div>
                  )}
                  <div className="text-xs text-slate-400">
                    {format(new Date(trade.data), 'HH:mm:ss', { locale: ptBR })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400">Entrada:</span>
                  <span className="text-white ml-1">{trade.entrada?.toFixed(5)}</span>
                </div>
                {trade.saida && (
                  <div>
                    <span className="text-slate-400">Saída:</span>
                    <span className="text-white ml-1">{trade.saida?.toFixed(5)}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400">SMA9:</span>
                  <span className="text-green-400 ml-1">{trade.sma9?.toFixed(5)}</span>
                </div>
                <div>
                  <span className="text-slate-400">SMA21:</span>
                  <span className="text-red-400 ml-1">{trade.sma21?.toFixed(5)}</span>
                </div>
                <div>
                  <span className="text-slate-400">RSI:</span>
                  <span className="text-purple-400 ml-1">{trade.rsi?.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-400">Modo:</span>
                  <span className={`ml-1 ${trade.modo === 'demo' ? 'text-blue-400' : 'text-yellow-400'}`}>
                    {trade.modo === 'demo' ? '📊 Demo' : '💵 Real'}
                  </span>
                </div>
              </div>

              {trade.status === 'fechado' && (
                <div className="mt-2 pt-2 border-t border-slate-700">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Saldo após:</span>
                    <span className="text-white font-semibold">
                      ${trade.saldo_depois?.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default TradeList;
