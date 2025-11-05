import React from 'react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

function Logs({ logs }) {
  const getLogColor = (tipo) => {
    switch (tipo) {
      case 'ERROR':
        return 'text-red-400';
      case 'SIGNAL':
        return 'text-yellow-400';
      case 'TRADE':
        return 'text-green-400';
      case 'STOP':
        return 'text-red-500 font-bold';
      case 'SYSTEM':
        return 'text-blue-400';
      case 'AUTH':
        return 'text-purple-400';
      default:
        return 'text-slate-400';
    }
  };

  const getLogIcon = (tipo) => {
    switch (tipo) {
      case 'ERROR':
        return '❌';
      case 'SIGNAL':
        return '📡';
      case 'TRADE':
        return '💹';
      case 'STOP':
        return '🛑';
      case 'SYSTEM':
        return '⚙️';
      case 'AUTH':
        return '🔐';
      case 'STRATEGY':
        return '📊';
      case 'CONFIG':
        return '⚙️';
      default:
        return '📝';
    }
  };

  return (
    <div className="card">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center">
        <span className="mr-2">📜</span>
        Logs do Sistema
      </h2>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {logs.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <p className="text-4xl mb-2">📜</p>
            <p>Nenhum log ainda</p>
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-lg bg-slate-900/50 border border-slate-700 hover:border-slate-600 transition-colors"
            >
              <div className="flex items-start gap-3">
                <span className="text-xl">{getLogIcon(log.tipo)}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-semibold ${getLogColor(log.tipo)}`}>
                      {log.tipo}
                    </span>
                    <span className="text-xs text-slate-500">
                      {format(new Date(log.data), 'HH:mm:ss', { locale: ptBR })}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 break-words">{log.mensagem}</p>
                  {log.detalhes && (
                    <details className="mt-2">
                      <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400">
                        Ver detalhes
                      </summary>
                      <pre className="text-xs text-slate-400 mt-2 p-2 bg-slate-950 rounded overflow-x-auto">
                        {typeof log.detalhes === 'string' 
                          ? log.detalhes 
                          : JSON.stringify(JSON.parse(log.detalhes), null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-slate-700">
        <p className="text-xs text-slate-500 mb-2">Legenda:</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
          <div className="flex items-center gap-1">
            <span>📡</span>
            <span className="text-yellow-400">Sinal detectado</span>
          </div>
          <div className="flex items-center gap-1">
            <span>💹</span>
            <span className="text-green-400">Trade executada</span>
          </div>
          <div className="flex items-center gap-1">
            <span>🛑</span>
            <span className="text-red-500">Stop/Take profit</span>
          </div>
          <div className="flex items-center gap-1">
            <span>❌</span>
            <span className="text-red-400">Erro</span>
          </div>
          <div className="flex items-center gap-1">
            <span>⚙️</span>
            <span className="text-blue-400">Sistema</span>
          </div>
          <div className="flex items-center gap-1">
            <span>🔐</span>
            <span className="text-purple-400">Autenticação</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Logs;
