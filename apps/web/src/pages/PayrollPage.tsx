import React, { useState, useEffect } from 'react';
import { Calculator, CheckCircle, DollarSign, Clock, User } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';
import { useAuthStore, canAccess } from '../store/auth.store';

export const PayrollPage: React.FC = () => {
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [preview, setPreview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periodError, setPeriodError] = useState('');
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiClient.get('/payroll'),
      apiClient.get('/users?limit=200')
    ]).then(([payrollRes, usersRes]) => {
      setPayrolls(payrollRes.data.payrolls);
      setUsers(usersRes.data.users.filter((u: any) => u.has_attendance));
    }).finally(() => setLoading(false));
  }, []);

  const calculate = async () => {
    setPeriodError('');
    if (new Date(periodStart) >= new Date(periodEnd)) {
      setPeriodError('La fecha de inicio debe ser anterior a la fecha de fin');
      return;
    }
    try {
      const { data } = await apiClient.post('/payroll/calculate', {
        user_id: selectedUser,
        period_start: periodStart,
        period_end: periodEnd,
      });
      setPreview(data);
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const savePayroll = async () => {
    try {
      await apiClient.post('/payroll', preview);
      addToast({ type: 'success', title: 'Liquidación Guardada', message: '' });
      setPreview(null);
      const { data } = await apiClient.get('/payroll');
      setPayrolls(data.payrolls);
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Liquidaciones</h1>
          <p className="text-sm text-text-sub">Cálculo de sueldos y pagos al personal</p>
        </div>
      </div>

      {/* Calculator */}
      <div className="bg-white rounded-3xl p-6 shadow-card">
        <h3 className="font-bold text-text-title mb-4 flex items-center gap-2"><Calculator size={18} /> Nueva Liquidación</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} className="px-4 py-3 bg-page-bg rounded-2xl text-sm">
            <option value="">Seleccionar usuario</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.payment_type})</option>)}
          </select>
          <input type="date" value={periodStart} onChange={e => setPeriodStart(e.target.value)} className="px-4 py-3 bg-page-bg rounded-2xl text-sm" />
          <input type="date" value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} className="px-4 py-3 bg-page-bg rounded-2xl text-sm" />
          {canAccess(user?.permissions, 'payroll:create') && (
            <button onClick={calculate} disabled={!selectedUser || !periodStart || !periodEnd} className="px-6 py-3 bg-primary text-white rounded-2xl font-medium text-sm disabled:opacity-50">
              Calcular
            </button>
          )}
        </div>
        {periodError && <p className="text-sm text-coral mt-2">{periodError}</p>}

        {preview && (
          <div className="mt-6 p-5 bg-page-bg rounded-2xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div><p className="text-xs text-text-sub">Horas Registradas</p><p className="text-xl font-bold text-text-title">{preview.hours_registered}h</p></div>
              <div><p className="text-xs text-text-sub">Horas Esperadas</p><p className="text-xl font-bold text-text-title">{preview.hours_expected}h</p></div>
              <div><p className="text-xs text-text-sub">Horas a Pagar</p><p className="text-xl font-bold text-primary">{preview.hours_to_pay}h</p></div>
              <div><p className="text-xs text-text-sub">Monto Total</p><p className="text-xl font-bold text-teal">${Number(preview.total_amount).toFixed(2)}</p></div>
            </div>
            <button onClick={savePayroll} className="px-6 py-2.5 bg-teal text-white rounded-2xl font-medium text-sm hover:bg-teal/90">
              Guardar Liquidación
            </button>
          </div>
        )}
      </div>

      {/* History */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-text-sub">Cargando...</p>
        </div>
      ) : payrolls.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-text-sub">
          <Calculator size={48} className="mb-4 opacity-40" />
          <p className="text-lg font-medium">No hay liquidaciones registradas</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-card overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100">
            <h3 className="font-bold text-text-title">Historial de Liquidaciones</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr className="bg-page-bg/50">
                <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Usuario</th>
                <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Periodo</th>
                <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Horas</th>
                <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Monto</th>
                <th className="text-center text-xs font-bold text-text-sub uppercase px-6 py-3">Estado</th>
              </tr>
            </thead>
            <tbody>
              {payrolls.map(p => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-page-bg/30">
                  <td className="px-6 py-4 text-sm font-medium text-text-title">{p.user.full_name}</td>
                  <td className="px-6 py-4 text-sm text-text-sub">{new Date(p.period_start).toLocaleDateString()} - {new Date(p.period_end).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-sm text-right">{p.hours_to_pay}h</td>
                  <td className="px-6 py-4 text-sm font-bold text-right">${Number(p.final_amount).toFixed(2)}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      p.status === 'PAID' ? 'bg-teal/10 text-teal' :
                      p.status === 'APPROVED' ? 'bg-primary-light text-primary' :
                      'bg-amber-100 text-amber-600'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
