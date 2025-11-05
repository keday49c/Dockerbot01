#!/usr/bin/env python3
"""
Binary Pulse - Bot de Opções Binárias
Estratégia: SMA 9/21 + RSI 14
Integração com Deriv API
"""

import asyncio
import json
import os
import sys
from datetime import datetime
from typing import Dict, List, Optional

import numpy as np
import pandas as pd
from deriv_api import DerivAPI
from dotenv import load_dotenv

# Carregar variáveis de ambiente
load_dotenv()

class BinaryPulseBot:
    """Bot de trading para opções binárias usando SMA + RSI"""
    
    def __init__(self, api_token: str, app_id: str, mode: str = 'demo'):
        """
        Inicializar bot
        
        Args:
            api_token: Token da API Deriv
            app_id: Application ID da Deriv
            mode: 'demo' ou 'real'
        """
        self.api_token = api_token
        self.app_id = app_id
        self.mode = mode
        self.api: Optional[DerivAPI] = None
        self.is_running = False
        self.candles: List[Dict] = []
        self.open_trade = None
        self.balance = 0
        self.initial_balance = 0
        
    async def connect(self):
        """Conectar à Deriv API"""
        try:
            self.api = DerivAPI(app_id=self.app_id)
            
            # Autorizar
            authorize = await self.api.authorize(self.api_token)
            
            if authorize.get('error'):
                raise Exception(f"Erro na autorização: {authorize['error']['message']}")
            
            self.balance = authorize['authorize']['balance']
            self.initial_balance = self.balance
            
            print(f"✅ Conectado à Deriv API")
            print(f"💰 Saldo: {self.balance} USD")
            print(f"📊 Modo: {self.mode}")
            
            return True
            
        except Exception as e:
            print(f"❌ Erro ao conectar: {e}")
            return False
    
    async def disconnect(self):
        """Desconectar da API"""
        if self.api:
            await self.api.clear()
            print("📴 Desconectado da Deriv API")
    
    async def get_candles(self, symbol: str = 'R_50', interval: int = 60, count: int = 50):
        """
        Obter candles históricos
        
        Args:
            symbol: Símbolo do ativo
            interval: Intervalo em segundos (60 = 1 minuto)
            count: Quantidade de candles
        """
        try:
            ticks_history = await self.api.ticks_history({
                'ticks_history': symbol,
                'adjust_start_time': 1,
                'count': count,
                'end': 'latest',
                'granularity': interval,
                'style': 'candles'
            })
            
            if ticks_history.get('error'):
                raise Exception(ticks_history['error']['message'])
            
            candles = ticks_history['candles']
            
            self.candles = [{
                'time': c['epoch'] * 1000,
                'open': float(c['open']),
                'high': float(c['high']),
                'low': float(c['low']),
                'close': float(c['close'])
            } for c in candles]
            
            return self.candles
            
        except Exception as e:
            print(f"❌ Erro ao obter candles: {e}")
            return []
    
    def calculate_sma(self, period: int) -> Optional[float]:
        """Calcular Simple Moving Average"""
        if len(self.candles) < period:
            return None
        
        closes = [c['close'] for c in self.candles[-period:]]
        return np.mean(closes)
    
    def calculate_rsi(self, period: int = 14) -> Optional[float]:
        """Calcular Relative Strength Index"""
        if len(self.candles) < period + 1:
            return None
        
        closes = [c['close'] for c in self.candles]
        deltas = np.diff(closes)
        
        gains = np.where(deltas > 0, deltas, 0)
        losses = np.where(deltas < 0, -deltas, 0)
        
        avg_gain = np.mean(gains[-period:])
        avg_loss = np.mean(losses[-period:])
        
        if avg_loss == 0:
            return 100
        
        rs = avg_gain / avg_loss
        rsi = 100 - (100 / (1 + rs))
        
        return rsi
    
    def analyze_strategy(self) -> Optional[Dict]:
        """
        Analisar estratégia e gerar sinal
        
        Returns:
            Dict com signal, sma9, sma21, rsi ou None
        """
        if len(self.candles) < 21:
            return None
        
        sma9 = self.calculate_sma(9)
        sma21 = self.calculate_sma(21)
        rsi = self.calculate_rsi(14)
        
        if not sma9 or not sma21 or not rsi:
            return None
        
        signal = None
        
        # Estratégia: SMA9 cruza SMA21 + RSI
        if sma9 > sma21 and rsi > 50:
            signal = 'CALL'
            print(f"🟢 SINAL CALL - SMA9: {sma9:.5f} > SMA21: {sma21:.5f} | RSI: {rsi:.2f}")
        elif sma9 < sma21 and rsi < 50:
            signal = 'PUT'
            print(f"🔴 SINAL PUT - SMA9: {sma9:.5f} < SMA21: {sma21:.5f} | RSI: {rsi:.2f}")
        
        if signal:
            return {
                'signal': signal,
                'sma9': sma9,
                'sma21': sma21,
                'rsi': rsi,
                'price': self.candles[-1]['close']
            }
        
        return None
    
    def check_stop_conditions(self) -> Optional[str]:
        """
        Verificar condições de stop
        
        Returns:
            'STOP_LOSS', 'TAKE_PROFIT' ou None
        """
        if self.initial_balance == 0:
            return None
        
        profit_percent = ((self.balance - self.initial_balance) / self.initial_balance) * 100
        
        # Stop Loss: 2%
        if profit_percent <= -2:
            print(f"🛑 STOP LOSS ACIONADO: {profit_percent:.2f}%")
            return 'STOP_LOSS'
        
        # Take Profit: 5%
        if profit_percent >= 5:
            print(f"✅ TAKE PROFIT ACIONADO: {profit_percent:.2f}%")
            return 'TAKE_PROFIT'
        
        return None
    
    async def open_trade(self, signal: str, indicators: Dict) -> bool:
        """
        Abrir trade
        
        Args:
            signal: 'CALL' ou 'PUT'
            indicators: Dicionário com indicadores
        """
        try:
            # Verificar se já tem trade aberta
            if self.open_trade:
                return False
            
            # Verificar stop conditions
            stop = self.check_stop_conditions()
            if stop:
                self.is_running = False
                return False
            
            # Parâmetros da trade
            proposal = await self.api.proposal({
                'proposal': 1,
                'amount': 10,  # Stake mínimo
                'basis': 'stake',
                'contract_type': signal,
                'currency': 'USD',
                'duration': 5,
                'duration_unit': 'm',
                'symbol': 'R_50'
            })
            
            if proposal.get('error'):
                raise Exception(proposal['error']['message'])
            
            # Comprar contrato
            buy = await self.api.buy({
                'buy': proposal['proposal']['id'],
                'price': 10
            })
            
            if buy.get('error'):
                raise Exception(buy['error']['message'])
            
            self.open_trade = {
                'contract_id': buy['buy']['contract_id'],
                'signal': signal,
                'entry_price': indicators['price'],
                'sma9': indicators['sma9'],
                'sma21': indicators['sma21'],
                'rsi': indicators['rsi'],
                'stake': 10,
                'open_time': datetime.now().isoformat()
            }
            
            print(f"💹 TRADE ABERTA: {signal}")
            print(f"   Contract ID: {self.open_trade['contract_id']}")
            print(f"   Entrada: {indicators['price']:.5f}")
            
            return True
            
        except Exception as e:
            print(f"❌ Erro ao abrir trade: {e}")
            return False
    
    async def check_trade_result(self):
        """Verificar resultado da trade aberta"""
        if not self.open_trade:
            return
        
        try:
            # Obter status do contrato
            proposal_open_contract = await self.api.proposal_open_contract({
                'proposal_open_contract': 1,
                'contract_id': self.open_trade['contract_id']
            })
            
            if proposal_open_contract.get('error'):
                raise Exception(proposal_open_contract['error']['message'])
            
            contract = proposal_open_contract['proposal_open_contract']
            
            # Verificar se trade fechou
            if contract.get('is_sold') or contract.get('status') == 'sold':
                profit = float(contract.get('profit', 0))
                self.balance += profit
                
                result = '✅ WIN' if profit > 0 else '❌ LOSS'
                print(f"{result} - Lucro: {profit:.2f} USD | Saldo: {self.balance:.2f} USD")
                
                self.open_trade = None
                
        except Exception as e:
            print(f"❌ Erro ao verificar trade: {e}")
    
    async def run(self, symbol: str = 'R_50', interval: int = 30):
        """
        Executar bot
        
        Args:
            symbol: Símbolo do ativo
            interval: Intervalo de polling em segundos
        """
        self.is_running = True
        print(f"🚀 Bot iniciado - Polling a cada {interval}s")
        
        while self.is_running:
            try:
                # Atualizar candles
                await self.get_candles(symbol=symbol, interval=60, count=50)
                
                # Verificar trade aberta
                if self.open_trade:
                    await self.check_trade_result()
                else:
                    # Analisar estratégia
                    analysis = self.analyze_strategy()
                    
                    if analysis:
                        # Abrir trade
                        await self.open_trade(analysis['signal'], analysis)
                
                # Aguardar intervalo
                await asyncio.sleep(interval)
                
            except Exception as e:
                print(f"❌ Erro no loop principal: {e}")
                await asyncio.sleep(interval)
        
        print("⏸️ Bot pausado")
    
    def stop(self):
        """Parar bot"""
        self.is_running = False


async def main():
    """Função principal"""
    # Obter credenciais
    api_token = os.getenv('DERIV_API_TOKEN')
    app_id = os.getenv('DERIV_APP_ID', '1089')
    mode = os.getenv('TRADING_MODE', 'demo')
    
    if not api_token:
        print("❌ DERIV_API_TOKEN não configurado no .env")
        sys.exit(1)
    
    # Criar bot
    bot = BinaryPulseBot(api_token, app_id, mode)
    
    # Conectar
    if not await bot.connect():
        sys.exit(1)
    
    try:
        # Executar bot
        await bot.run(symbol='R_50', interval=30)
    except KeyboardInterrupt:
        print("\n⏸️ Bot interrompido pelo usuário")
    finally:
        await bot.disconnect()


if __name__ == '__main__':
    asyncio.run(main())
