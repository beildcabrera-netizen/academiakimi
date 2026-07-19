import React, { useState } from 'react';
import { X, Search, LogIn, LogOut, User } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';

interface UserResult {
  id: string;
  full_name: string;
  ci: string;
  role: string;
}

export const ManualRegisterModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<UserResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { addToast } = useUIStore();

  const handleSearch = async () => {
    if (!search.trim()) return;
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/users?search=${search}&limit=10`);
      setResults(data.users);
    } catch {
      addToast({ type: 'error', message: 'Error buscando usuarios' });
    }
    setLoading(false);
  };

  const handleRegister = async (userId: string, action: 'entry' | 'exit') => {
    try {
      await apiClient.post('/access/manual', { userId, action });
      addToast({ 
        type: 'success', 
        title: action === 'entry' ? 'Entrada Manual' : 'Salida Manual',
        message: 'Registro completado correctamente' 
      });
      onClose();
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message || 'Error al registrar' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-text-title">Registro Manual</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-xl transition-all">
            <X size={20} className="text-text-sub" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex gap-2 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-sub" size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Buscar por CI, nombre o teléfono..."
                className="w-full pl-10 pr-4 py-3 bg-page-bg rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-6 py-3 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {loading ? '...' : 'Buscar'}
            </button>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {results.map((user) => (
              <div key={user.id} className="flex items-center gap-3 p-4 bg-page-bg rounded-2xl">
                <div className="w-10 h-10 bg-primary-light rounded-xl flex items-center justify-center">
                  <User size={18} className="text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-text-title">{user.full_name}</p>
                  <p className="text-xs text-text-sub">CI: {user.ci} • {user.role}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleRegister(user.id, 'entry')}
                    className="flex items-center gap-1 px-3 py-2 bg-teal text-white rounded-xl text-xs font-medium hover:bg-teal/90 transition-all"
                  >
                    <LogIn size={14} /> Entrada
                  </button>
                  <button
                    onClick={() => handleRegister(user.id, 'exit')}
                    className="flex items-center gap-1 px-3 py-2 bg-coral text-white rounded-xl text-xs font-medium hover:bg-coral/90 transition-all"
                  >
                    <LogOut size={14} /> Salida
                  </button>
                </div>
              </div>
            ))}
            {results.length === 0 && !loading && search && (
              <p className="text-center text-text-sub text-sm py-8">No se encontraron resultados</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
