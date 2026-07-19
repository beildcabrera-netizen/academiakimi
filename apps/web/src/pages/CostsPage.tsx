import React, { useState, useEffect } from 'react';
import { Plus, Filter, TrendingDown, Calendar } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';
import { useAuthStore, canAccess } from '../store/auth.store';

export const CostsPage: React.FC = () => {
  const [costs, setCosts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category_id: '', amount: '', description: '', date: new Date().toISOString().split('T')[0] });
  const [loading, setLoading] = useState(true);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiClient.get('/costs'),
      apiClient.get('/costs/categories')
    ]).then(([costsRes, catRes]) => {
      setCosts(costsRes.data.costs);
      setCategories(catRes.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleSubmit = async () => {
    try {
      await apiClient.post('/costs', form);
      addToast({ type: 'success', title: 'Gasto Registrado', message: '' });
      setShowForm(false);
      const { data } = await apiClient.get('/costs');
      setCosts(data.costs);
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const totalCosts = costs.reduce((s, c) => s + Number(c.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Costos Operativos</h1>
          <p className="text-sm text-text-sub">Registro de gastos de la academia</p>
        </div>
          {canAccess(user?.permissions, 'costs:create') && (
            <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-2xl font-medium text-sm shadow-lg">
            <Plus size={18} /> Nuevo Gasto
          </button>
          )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-text-sub">Cargando...</p>
        </div>
      ) : costs.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-text-sub">
          <TrendingDown size={48} className="mb-4 opacity-40" />
          <p className="text-lg font-medium">No hay costos registrados</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="bg-white rounded-3xl p-5 shadow-card">
              <p className="text-xs text-text-sub font-medium uppercase">Total Gastos</p>
              <p className="text-2xl font-bold text-coral mt-2">${totalCosts.toFixed(2)}</p>
            </div>
            {categories.map(cat => {
              const catTotal = costs.filter(c => c.category_id === cat.id).reduce((s, c) => s + Number(c.amount), 0);
              return (
                <div key={cat.id} className="bg-white rounded-3xl p-5 shadow-card">
                  <p className="text-xs text-text-sub font-medium uppercase">{cat.name}</p>
                  <p className="text-xl font-bold text-text-title mt-2">${catTotal.toFixed(2)}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-white rounded-3xl shadow-card overflow-hidden">
            <div className="px-6 py-5 border-b border-gray-100">
              <h3 className="font-bold text-text-title">Historial de Gastos</h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="bg-page-bg/50">
                  <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Fecha</th>
                  <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Categoría</th>
                  <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Descripción</th>
                  <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Monto</th>
                </tr>
              </thead>
              <tbody>
                {costs.map(c => (
                  <tr key={c.id} className="border-b border-gray-50 hover:bg-page-bg/30">
                    <td className="px-6 py-4 text-sm text-text-sub">{new Date(c.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-sm font-medium text-text-title">{c.category.name}</td>
                    <td className="px-6 py-4 text-sm text-text-sub">{c.description}</td>
                    <td className="px-6 py-4 text-sm font-bold text-right text-coral">${Number(c.amount).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-text-title mb-4">Registrar Gasto</h3>
            <div className="space-y-4">
              <select value={form.category_id} onChange={e => setForm({...form, category_id: e.target.value})} className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm">
                <option value="">Seleccionar categoría</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} placeholder="Monto" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
              <input type="text" value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Descripción" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
              <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="flex-1 py-3 bg-page-bg rounded-2xl font-medium text-sm">Cancelar</button>
              <button onClick={handleSubmit} disabled={!form.category_id || !form.amount || Number(form.amount) <= 0} className="flex-1 py-3 bg-primary text-white rounded-2xl font-medium text-sm disabled:opacity-50">Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
