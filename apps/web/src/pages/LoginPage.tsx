import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/auth.store';
import { Waves } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setPasswordError('');
    setError('');

    let valid = true;
    if (!/\S+@\S+\.\S+/.test(email)) {
      setEmailError('Correo electrónico inválido');
      valid = false;
    }
    if (password.length < 6) {
      setPasswordError('La contraseña debe tener al menos 6 caracteres');
      valid = false;
    }
    if (!valid) return;

    setLoading(true);
    try {
      const { data } = await apiClient.post('/auth/login', { email, password });
      setAuth(data.access_token, data.user);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Error de autenticación');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-page-bg flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Waves size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-text-title">Academia de Natación</h1>
          <p className="text-sm text-text-sub mt-1">Inicia sesión para continuar</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-text-sub uppercase tracking-wider mb-1.5 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-4 py-3 bg-page-bg rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${emailError ? 'ring-2 ring-coral' : ''}`}
              placeholder="admin@academia.com"
              required
            />
            {emailError && <p className="text-xs text-coral mt-1">{emailError}</p>}
          </div>
          <div>
            <label className="text-xs font-semibold text-text-sub uppercase tracking-wider mb-1.5 block">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full px-4 py-3 bg-page-bg rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 ${passwordError ? 'ring-2 ring-coral' : ''}`}
              placeholder="••••••"
              required
            />
            {passwordError && <p className="text-xs text-coral mt-1">{passwordError}</p>}
          </div>

          {error && (
            <div className="p-3 bg-coral/10 text-coral rounded-xl text-sm font-medium text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all disabled:opacity-50 shadow-lg"
          >
            {loading ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
};
