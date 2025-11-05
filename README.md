# ⚡ Binary Pulse

**Bot fullstack de opções binárias** - Estratégia automatizada SMA 9/21 + RSI 14, integrado com Deriv API.

## 🎯 Visão Geral

Bot 100% local, Dockerizado, com estratégia automática de trading baseada em médias móveis e RSI. Nenhum dado vai para a nuvem.

### ✨ Características

- **Frontend**: React + Tailwind CSS
- **Backend**: Node.js + Express
- **Bot**: Python com Deriv API
- **Banco**: SQLite local
- **Deploy**: Docker + docker-compose
- **Segurança**: Senha bcrypt (20+ chars), API keys criptografadas (AES-256)

## 📊 Estratégia de Trading

### Sinais de Entrada

- **CALL (Compra)**: SMA9 > SMA21 **E** RSI > 50
- **PUT (Venda)**: SMA9 < SMA21 **E** RSI < 50

### Parâmetros

- ⏱️ **Expiração**: 5 minutos
- 💰 **Lote**: Mínimo (10 USD)
- 🎯 **Take Profit**: 5% ao dia → pausa automática
- 🛑 **Stop Loss**: 2% de perda → desliga automático
- 🔄 **Rate Limiting**: 1 trade a cada 2 minutos
- 📡 **Polling**: Atualização a cada 30 segundos

### Recursos de Segurança

- ✅ Uma trade aberta por vez
- ✅ Sem martingale
- ✅ Modo simulação (paper trading)
- ✅ Backup automático a cada hora
- ✅ Logs completos no banco

## 🚀 Instalação e Uso

### 1️⃣ Pré-requisitos

- Docker e docker-compose instalados
- Conta na [Deriv](https://app.deriv.com/) (demo ou real)
- API Token da Deriv ([obter aqui](https://app.deriv.com/account/api-token))

### 2️⃣ Configuração

```bash
# 1. Clone o repositório
git clone https://github.com/keday49c/Dockerbot01.git
cd Dockerbot01

# 2. Configure variáveis de ambiente
cp .env.example .env
nano .env  # Edite com suas credenciais Deriv

# 3. Build do Docker
docker-compose build

# 4. Iniciar serviços
docker-compose up -d

# 5. Acessar interface
# Abra: http://localhost:8080
```

### 3️⃣ Primeiro Acesso

1. **Criar conta**: Registre-se com usuário e senha (mínimo 20 caracteres)
2. **Login**: Entre com suas credenciais
3. **Configurar modo**:
   - 📊 **Demo**: Usa conta demo da Deriv (sem risco)
   - 💰 **Real**: Usa dinheiro real (requer senha para ativar)
4. **Definir saldo inicial**: Digite o saldo disponível
5. **Ligar bot**: Clique em "▶️ Ligar Bot"

## 📁 Estrutura do Projeto

```
binary-pulse/
├── server/                 # Backend Node.js
│   ├── index.js           # Servidor Express
│   ├── database.js        # SQLite + queries
│   ├── auth.js            # Autenticação JWT + bcrypt
│   └── strategy.js        # Lógica de trading
├── client/                # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   │   ├── Login.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Chart.js
│   │   │   ├── Stats.js
│   │   │   ├── TradeList.js
│   │   │   └── Logs.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── public/
├── bot/                   # Bot Python
│   ├── strategy.py        # Integração Deriv API
│   └── requirements.txt
├── backup/                # Backups automáticos (JSON)
├── docker-compose.yml     # Orquestração Docker
├── Dockerfile             # Imagem Docker
├── .env.example           # Template de configuração
└── README.md              # Este arquivo
```

## 🔧 API Endpoints

### Autenticação

- `POST /api/auth/register` - Criar novo usuário
- `POST /api/auth/login` - Login

### Bot

- `GET /api/status` - Status do bot (saldo, trades, lucro)
- `POST /api/bot/start` - Iniciar bot
- `POST /api/bot/stop` - Parar bot
- `GET /api/candles` - Candles atuais

### Trades

- `GET /api/trades` - Listar todas as trades
- `GET /api/trades/today` - Trades de hoje + estatísticas

### Logs

- `GET /api/logs` - Logs recentes do sistema

### API Keys

- `POST /api/keys` - Salvar API keys da Deriv (criptografadas)
- `GET /api/keys/check` - Verificar se API keys existem

## 🎨 Interface

### Dashboard Principal

- 📊 **Gráfico de Preços**: Candles + SMA9 (verde) + SMA21 (vermelho)
- 📈 **RSI**: Subgráfico com indicador RSI 14
- 💰 **Estatísticas**: Saldo, lucro do dia, taxa de acerto, trades
- 📋 **Histórico de Trades**: Todas as operações do dia
- 📜 **Logs**: Sistema, sinais, trades, erros em tempo real
- ⏸️ **Controles**: Ligar/desligar, modo demo/real, saldo inicial

### Alertas Automáticos

- 🛑 **Stop Loss**: Alerta visual quando perda atinge 2%
- ✅ **Take Profit**: Alerta visual quando lucro atinge 5%
- 🟡 **Trade Aberta**: Badge pulsante durante operação ativa

## 📊 Banco de Dados

### Tabelas

- **users**: Usuários do sistema
- **api_keys**: API keys da Deriv (criptografadas)
- **trades**: Histórico de operações
- **logs**: Logs do sistema
- **config**: Configurações gerais

### Backup Automático

- ✅ A cada hora, salva backup em `./backup/backup_YYYY-MM-DD_HH-mm-ss.json`
- ✅ Mantém últimos 24 backups
- ✅ Inclui: trades, estatísticas, saldo, modo

## 🔒 Segurança

### Autenticação

- ✅ Senha com **mínimo 20 caracteres**
- ✅ Hash bcrypt com 10 salt rounds
- ✅ JWT com expiração de 24 horas
- ✅ Sem acesso ao bot sem login

### Criptografia

- ✅ API keys criptografadas com **AES-256-CBC**
- ✅ Chave de criptografia em variável de ambiente
- ✅ IV único por criptografia

### Isolamento

- ✅ Banco SQLite local (não vai para nuvem)
- ✅ Backups apenas locais
- ✅ Docker isolado
- ✅ Nenhum dado sensível em logs

## 🐛 Troubleshooting

### Bot não inicia

```bash
# Verificar logs
docker-compose logs -f bot-pulse

# Verificar se porta 8080 está disponível
lsof -i :8080

# Reiniciar serviços
docker-compose restart
```

### Erro de API Deriv

- ✅ Verifique se o token está correto em `.env`
- ✅ Confirme que o token tem permissões de trading
- ✅ Teste no modo demo primeiro

### Banco de dados corrompido

```bash
# Parar serviços
docker-compose down

# Remover banco
rm database.db

# Reiniciar (cria novo banco)
docker-compose up -d
```

## 📈 Comandos Úteis

```bash
# Build e iniciar
docker-compose up -d --build

# Parar
docker-compose down

# Ver logs
docker-compose logs -f

# Entrar no container
docker exec -it binary-pulse sh

# Backup manual do banco
cp database.db database_backup_$(date +%Y%m%d_%H%M%S).db

# Limpar tudo (CUIDADO: apaga dados)
docker-compose down -v
rm database.db
```

## 🚨 Avisos Importantes

- ⚠️ **Trading envolve risco**: Pode perder todo o capital investido
- ⚠️ **Teste em demo primeiro**: Use modo simulação antes de operar real
- ⚠️ **Não é garantia de lucro**: Estratégia pode ter períodos de perda
- ⚠️ **Responsabilidade**: Você é responsável por suas operações
- ⚠️ **Sem suporte financeiro**: Este é um projeto educacional

## 🎓 Aprendizados

Este projeto demonstra:

- ✅ Arquitetura fullstack moderna
- ✅ Integração com APIs de trading
- ✅ Análise técnica (SMA, RSI)
- ✅ Gestão de risco (stop loss, take profit)
- ✅ Segurança (criptografia, autenticação)
- ✅ Containerização com Docker
- ✅ Persistência de dados local
- ✅ Interface responsiva com React

## 📝 Licença

MIT License - Use por sua conta e risco.

## 👨‍💻 Autor

Desenvolvido por **keday49c**

---

**🎯 Boa sorte com seus trades! Lembre-se: opere com responsabilidade.**
