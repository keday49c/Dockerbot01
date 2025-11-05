import React, { useState } from 'react';
import axios from 'axios';

function Login({ onLogin, apiUrl }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username || !password) {
      setError('Preencha todos os campos');
      return;
    }

    if (password.length < 20) {
      setError('Senha deve ter no mínimo 20 caracteres');
      return;
    }

    setLoading(true);

    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const response = await axios.post(`${apiUrl}${endpoint}`, {
        username,
        password
      });

      if (response.data.success) {
        if (isRegister) {
          setError('');
          alert('Usuário criado com sucesso! Faça login.');
          setIsRegister(false);
          setPassword('');
        } else {
          onLogin(response.data.token, response.data.user);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao processar requisição');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="card max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-500 mb-2">⚡ Binary Pulse</h1>
          <p className="text-slate-400">Bot de Opções Binárias - SMA + RSI</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Usuário
            </label>
            <input
              type="text"
              className="input w-full"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Digite seu usuário"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Senha (mínimo 20 caracteres)
            </label>
            <input
              type="password"
              className="input w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Digite sua senha segura"
              disabled={loading}
              minLength="20"
            />
            <p className="text-xs text-slate-400 mt-1">
              {password.length}/20 caracteres
            </p>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-500 rounded-lg p-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary w-full"
            disabled={loading}
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <div className="loading w-5 h-5 mr-2"></div>
                Processando...
              </span>
            ) : (
              isRegister ? 'Criar Conta' : 'Entrar'
            )}
          </button>

          <div className="text-center">
            <button
              type="button"
              className="text-blue-400 hover:text-blue-300 text-sm"
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
                setPassword('');
              }}
              disabled={loading}
            >
              {isRegister ? 'Já tem conta? Faça login' : 'Não tem conta? Registre-se'}
            </button>
          </div>
        </form>

        <div className="mt-6 p-4 bg-slate-900/50 rounded-lg">
          <h3 className="font-semibold text-sm mb-2 text-yellow-400">🔒 Segurança</h3>
          <ul className="text-xs text-slate-400 space-y-1">
            <li>✓ Senha com mínimo 20 caracteres</li>
            <li>✓ Criptografia AES-256 para API keys</li>
            <li>✓ Todos os dados armazenados localmente</li>
            <li>✓ Nenhum dado enviado para nuvem</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Login;
