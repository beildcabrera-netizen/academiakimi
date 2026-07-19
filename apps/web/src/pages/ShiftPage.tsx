import React, { useState, useEffect } from 'react';
import { DoorOpen, DoorClosed, DollarSign, ArrowDownCircle, Plus, Receipt, AlertTriangle } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';
import { useAuthStore, canAccess } from '../store/auth.store';

export const ShiftPage: React.FC = () => {
  const [activeShift, setActiveShift] = useState<any>(null);
  const [openingAmount, setOpeningAmount] = useState('');
  const [movementType, setMovementType] = useState<'WITHDRAWAL' | 'EXPENSE'>('WITHDRAWAL');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementReason, setMovementReason] = useState('');
  const [closingAmount, setClosingAmount] = useState('');
  const [showMovementModal, setShowMovementModal] = useState(false);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  const fetchActive = async () => {
    try {
      const { data } = await apiClient.get('/shifts/active');
      setActiveShift(data);
    } catch {
      setActiveShift(null);
    }
  };

  useEffect(() => { fetchActive(); }, []);

  const handleOpen = async () => {
    try {
      await apiClient.post('/shifts/open', { opening_amount: Number(openingAmount) });
      addToast({ type: 'success', title: 'Turno Abierto', message: 'El turno ha sido iniciado correctamente' });
      fetchActive();
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const handleClose = async () => {
    try {
      await apiClient.post(`/shifts/${activeShift.id}/close`, { physical_amount: Number(closingAmount) });
      addToast({ type: 'success', title: 'Turno Cerrado', message: 'Arqueo completado' });
      setActiveShift(null);
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const handleMovement = async () => {
    try {
      await apiClient.post(`/shifts/${activeShift.id}/movements`, {
        type: movementType,
        amount: Number(movementAmount),
        reason: movementReason,
      });
      addToast({ type: 'success', title: 'Movimiento Registrado', message: '' });
      setShowMovementModal(false);
      fetchActive();
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const totalPayments = activeShift?.payments?.reduce((s: number, p: any) => s + Number(p.final_amount), 0) || 0;
  const totalMovements = activeShift?.movements?.reduce((s: number, m: any) => {
    return m.type === 'WITHDRAWAL' || m.type === 'EXPENSE' ? s - Number(m.amount) : s + Number(m.amount);
  }, 0) || 0;
  const expected = Number(activeShift?.opening_amount || 0) + totalPayments + totalMovements;

  if (!activeShift) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="bg-white rounded-3xl p-8 shadow-card text-center max-w-md w-full">
          <div className="w-16 h-16 bg-primary-light rounded-2xl flex items-center justify-center mx-auto mb-4">
            <DoorOpen size={28} className="text-primary" />
          </div>
          <h2 className="text-xl font-bold text-text-title mb-2">No hay turno activo</h2>
          <p className="text-sm text-text-sub mb-6">Abre un nuevo turno para comenzar a registrar pagos</p>
          <div className="flex items-center gap-3 justify-center">
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-text-sub" size={16} />
              <input
                type="number"
                value={openingAmount}
                onChange={(e) => setOpeningAmount(e.target.value)}
                placeholder="Monto inicial"
                className="pl-9 pr-4 py-3 bg-page-bg rounded-2xl text-sm w-40 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            {canAccess(user?.permissions, 'shifts:create') && (
              <button
                onClick={handleOpen}
                disabled={!openingAmount}
                className="px-6 py-3 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all disabled:opacity-50 shadow-lg"
              >
                Abrir Turno
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Turno Activo</h1>
          <p className="text-sm text-text-sub">Iniciado: {new Date(activeShift.created_at).toLocaleString()}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowMovementModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-page-bg text-text-title rounded-2xl font-medium text-sm hover:bg-primary-light/30 transition-all"
          >
            <ArrowDownCircle size={16} /> Movimiento
          </button>
          <button
            onClick={() => setClosingAmount(String(expected))}
            className="flex items-center gap-2 px-5 py-2.5 bg-coral text-white rounded-2xl font-medium text-sm hover:bg-coral/90 transition-all shadow-lg"
          >
            <DoorClosed size={16} /> Cerrar Turno
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        {[
          { label: 'Monto Inicial', value: `$${Number(activeShift.opening_amount).toFixed(2)}`, color: 'bg-primary' },
          { label: 'Pagos Recibidos', value: `$${totalPayments.toFixed(2)}`, color: 'bg-teal' },
          { label: 'Movimientos', value: `$${totalMovements.toFixed(2)}`, color: 'bg-sky-blue' },
          { label: 'Esperado', value: `$${expected.toFixed(2)}`, color: 'bg-primary-light text-primary' },
        ].map((kpi, i) => (
          <div key={i} className="bg-white rounded-3xl p-5 shadow-card">
            <p className="text-xs text-text-sub font-medium uppercase tracking-wider">{kpi.label}</p>
            <p className="text-2xl font-bold text-text-title mt-2">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-3xl shadow-card overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="font-bold text-text-title">Pagos del Turno</h3>
          <span className="text-xs text-text-sub">{activeShift.payments?.length || 0} registros</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-page-bg/50">
                <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Alumno</th>
                <th className="text-left text-xs font-bold text-text-sub uppercase px-6 py-3">Plan</th>
                <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Monto</th>
                <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Descuento</th>
                <th className="text-right text-xs font-bold text-text-sub uppercase px-6 py-3">Total</th>
              </tr>
            </thead>
            <tbody>
              {activeShift.payments?.map((p: any) => (
                <tr key={p.id} className="border-b border-gray-50 hover:bg-page-bg/30 transition-all">
                  <td className="px-6 py-4 text-sm font-medium text-text-title">{p.enrollment.student.user.full_name}</td>
                  <td className="px-6 py-4 text-sm text-text-sub">{p.enrollment.plan.name}</td>
                  <td className="px-6 py-4 text-sm text-right">${Number(p.amount).toFixed(2)}</td>
                  <td className="px-6 py-4 text-sm text-right text-teal">{p.discount_amount ? `-$${Number(p.discount_amount).toFixed(2)}` : '—'}</td>
                  <td className="px-6 py-4 text-sm font-bold text-right text-primary">${Number(p.final_amount).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Close Modal */}
      {closingAmount && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-text-title mb-4">Cierre de Turno</h3>
            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-text-sub">Efectivo esperado</span>
                <span className="font-bold">${expected.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-sub">Efectivo físico</span>
                <input
                  type="number"
                  value={closingAmount}
                  onChange={(e) => setClosingAmount(e.target.value)}
                  className="w-32 text-right px-3 py-1 bg-page-bg rounded-xl text-sm font-bold"
                />
              </div>
              {Number(closingAmount) !== expected && (
                <div className={`flex items-center gap-2 p-3 rounded-xl ${Number(closingAmount) > expected ? 'bg-teal/10 text-teal' : 'bg-coral/10 text-coral'}`}>
                  <AlertTriangle size={16} />
                  <span className="text-sm font-medium">Discrepancia: ${(Number(closingAmount) - expected).toFixed(2)}</span>
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setClosingAmount('')} className="flex-1 py-3 bg-page-bg rounded-2xl font-medium text-sm">Cancelar</button>
              <button onClick={handleClose} className="flex-1 py-3 bg-coral text-white rounded-2xl font-medium text-sm hover:bg-coral/90">Confirmar Cierre</button>
            </div>
          </div>
        </div>
      )}

      {/* Movement Modal */}
      {showMovementModal && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-md w-full mx-4">
            <h3 className="text-xl font-bold text-text-title mb-4">Nuevo Movimiento</h3>
            <div className="space-y-4">
              <div className="flex gap-2">
                {['WITHDRAWAL', 'EXPENSE'].map(t => (
                  <button
                    key={t}
                    onClick={() => setMovementType(t as any)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium ${movementType === t ? 'bg-primary text-white' : 'bg-page-bg text-text-sub'}`}
                  >
                    {t === 'WITHDRAWAL' ? 'Retiro' : 'Gasto'}
                  </button>
                ))}
              </div>
              <input type="number" value={movementAmount} onChange={e => setMovementAmount(e.target.value)} placeholder="Monto" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
              <input type="text" value={movementReason} onChange={e => setMovementReason(e.target.value)} placeholder="Motivo" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowMovementModal(false)} className="flex-1 py-3 bg-page-bg rounded-2xl font-medium text-sm">Cancelar</button>
              <button onClick={handleMovement} disabled={!movementAmount || !movementReason} className="flex-1 py-3 bg-primary text-white rounded-2xl font-medium text-sm disabled:opacity-50">Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
