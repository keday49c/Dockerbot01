import React, { useEffect, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function Chart({ candles }) {
  const chartRef = useRef(null);

  // Calcular SMA
  const calculateSMA = (data, period) => {
    const sma = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period - 1) {
        sma.push(null);
      } else {
        const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b.close, 0);
        sma.push(sum / period);
      }
    }
    return sma;
  };

  // Calcular RSI
  const calculateRSI = (data, period = 14) => {
    const rsi = [];
    for (let i = 0; i < data.length; i++) {
      if (i < period) {
        rsi.push(null);
      } else {
        let gains = 0;
        let losses = 0;
        for (let j = i - period + 1; j <= i; j++) {
          const change = data[j].close - data[j - 1].close;
          if (change > 0) gains += change;
          else losses -= change;
        }
        const avgGain = gains / period;
        const avgLoss = losses / period;
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
      }
    }
    return rsi;
  };

  const sma9 = calculateSMA(candles, 9);
  const sma21 = calculateSMA(candles, 21);
  const rsi = calculateRSI(candles, 14);

  const labels = candles.map((c, i) => {
    const date = new Date(c.time);
    return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  });

  const priceData = {
    labels,
    datasets: [
      {
        label: 'Preço',
        data: candles.map(c => c.close),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 2,
        pointHoverRadius: 5
      },
      {
        label: 'SMA 9',
        data: sma9,
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 0
      },
      {
        label: 'SMA 21',
        data: sma21,
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'transparent',
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 0
      }
    ]
  };

  const rsiData = {
    labels,
    datasets: [
      {
        label: 'RSI',
        data: rsi,
        borderColor: 'rgb(168, 85, 247)',
        backgroundColor: 'rgba(168, 85, 247, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 0
      }
    ]
  };

  const priceOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'rgb(226, 232, 240)',
          font: { size: 12 }
        }
      },
      title: {
        display: true,
        text: 'Gráfico de Preços + SMA 9 & 21',
        color: 'rgb(226, 232, 240)',
        font: { size: 16, weight: 'bold' }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: 'rgb(226, 232, 240)',
        bodyColor: 'rgb(226, 232, 240)',
        borderColor: 'rgb(71, 85, 105)',
        borderWidth: 1
      }
    },
    scales: {
      y: {
        ticks: { color: 'rgb(148, 163, 184)' },
        grid: { color: 'rgba(71, 85, 105, 0.3)' }
      },
      x: {
        ticks: { 
          color: 'rgb(148, 163, 184)',
          maxRotation: 45,
          minRotation: 45
        },
        grid: { color: 'rgba(71, 85, 105, 0.3)' }
      }
    }
  };

  const rsiOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'rgb(226, 232, 240)',
          font: { size: 12 }
        }
      },
      title: {
        display: true,
        text: 'RSI (14)',
        color: 'rgb(226, 232, 240)',
        font: { size: 16, weight: 'bold' }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: 'rgb(226, 232, 240)',
        bodyColor: 'rgb(226, 232, 240)',
        borderColor: 'rgb(71, 85, 105)',
        borderWidth: 1
      }
    },
    scales: {
      y: {
        min: 0,
        max: 100,
        ticks: { 
          color: 'rgb(148, 163, 184)',
          callback: (value) => value.toFixed(0)
        },
        grid: { color: 'rgba(71, 85, 105, 0.3)' }
      },
      x: {
        ticks: { 
          color: 'rgb(148, 163, 184)',
          maxRotation: 45,
          minRotation: 45
        },
        grid: { color: 'rgba(71, 85, 105, 0.3)' }
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Price Chart */}
      <div className="card">
        <div style={{ height: '400px' }}>
          <Line ref={chartRef} data={priceData} options={priceOptions} />
        </div>
      </div>

      {/* RSI Chart */}
      <div className="card">
        <div style={{ height: '250px' }}>
          <Line data={rsiData} options={rsiOptions} />
        </div>
        
        {/* RSI Zones */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="text-center p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
            <div className="text-xs text-green-400 font-semibold">Zona de Sobrecompra</div>
            <div className="text-lg font-bold text-green-500">RSI {'>'} 70</div>
          </div>
          <div className="text-center p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="text-xs text-blue-400 font-semibold">Zona Neutra</div>
            <div className="text-lg font-bold text-blue-500">30 {'<'} RSI {'<'} 70</div>
          </div>
          <div className="text-center p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
            <div className="text-xs text-red-400 font-semibold">Zona de Sobrevenda</div>
            <div className="text-lg font-bold text-red-500">RSI {'<'} 30</div>
          </div>
        </div>
      </div>

      {/* Strategy Info */}
      <div className="card bg-blue-500/10 border-blue-500/30">
        <h3 className="text-lg font-bold text-blue-400 mb-3">📊 Estratégia Ativa</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-green-400 font-semibold mb-1">🟢 CALL (Compra)</p>
            <p className="text-slate-300">SMA9 {'>'} SMA21 <span className="text-slate-500">E</span> RSI {'>'} 50</p>
          </div>
          <div>
            <p className="text-red-400 font-semibold mb-1">🔴 PUT (Venda)</p>
            <p className="text-slate-300">SMA9 {'<'} SMA21 <span className="text-slate-500">E</span> RSI {'<'} 50</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-blue-500/20 text-xs text-slate-400">
          <p>⏱️ Expiração: 5 minutos • 🎯 Take Profit: 5% • 🛑 Stop Loss: 2%</p>
        </div>
      </div>
    </div>
  );
}

export default Chart;
