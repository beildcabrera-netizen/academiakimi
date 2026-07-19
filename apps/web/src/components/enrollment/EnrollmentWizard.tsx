import React, { useState, useEffect } from 'react';
import { ChevronRight, ChevronLeft, Check, Printer, CreditCard } from 'lucide-react';
import { apiClient } from '../../api/client';
import { useUIStore } from '../../store/ui.store';

const steps = ['Datos Personales', 'Plan y Grupo', 'Pago', 'Tarjeta'];

export const EnrollmentWizard: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [step, setStep] = useState(0);
  const [plans, setPlans] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [form, setForm] = useState<any>({});
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [discount, setDiscount] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { addToast } = useUIStore();

  useEffect(() => {
    apiClient.get('/academy/groups/plans').then(r => setPlans(r.data));
    apiClient.get('/academy/groups').then(r => setGroups(r.data));
  }, []);

  const handlePlanSelect = (plan: any) => {
    setSelectedPlan(plan);
    // Simular descuento por antigüedad (en producción se envía fecha de primera inscripción)
    setDiscount({ amount: 0, percentage: 0, reason: '' });
  };

  const handleEnroll = async () => {
    setLoading(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const { data } = await apiClient.post('/academy/enrollments', {
        student_id: form.studentId,
        group_id: selectedGroup.id,
        plan_id: selectedPlan.id,
        start_date: new Date().toISOString(),
        payment_methods: [{ method: 'cash', amount: selectedPlan.price - (discount?.amount || 0) }],
        idempotency_key: idempotencyKey,
      });
      setDiscount(data.discount);
      setStep(3);
      addToast({ type: 'success', title: 'Inscripción Exitosa', message: `${data.enrollment.student.user.full_name} inscrito correctamente` });
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message || 'Error en inscripción' });
    }
    setLoading(false);
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {['full_name','ci','email','phone','tutor_name','tutor_phone'].map((field) => (
                <div key={field}>
                  <label className="text-xs font-semibold text-text-sub uppercase tracking-wider mb-1.5 block">
                    {field.replace('_', ' ')}
                  </label>
                  <input
                    className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    value={form[field] || ''}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-text-title mb-3">Seleccionar Plan</h3>
              <div className="grid grid-cols-2 gap-3">
                {plans.map(p => (
                  <button
                    key={p.id}
                    onClick={() => handlePlanSelect(p)}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${
                      selectedPlan?.id === p.id ? 'border-primary bg-primary-light/30' : 'border-transparent bg-page-bg'
                    }`}
                  >
                    <p className="font-bold text-text-title">{p.name}</p>
                    <p className="text-lg font-bold text-primary mt-1">${p.price}</p>
                    <p className="text-xs text-text-sub">{p.duration_days} días • {p.type}</p>
                  </button>
                ))}
              </div>
            </div>
            {selectedPlan && (
              <div>
                <h3 className="text-sm font-bold text-text-title mb-3">Seleccionar Grupo</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {groups.filter(g => g.plan_id === selectedPlan.id).map(g => (
                    <button
                      key={g.id}
                      onClick={() => setSelectedGroup(g)}
                      disabled={g.is_full}
                      className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-all ${
                        selectedGroup?.id === g.id ? 'bg-primary text-white' : g.is_full ? 'bg-gray-100 opacity-50' : 'bg-page-bg hover:bg-primary-light/20'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-sm">{g.name}</p>
                        <p className="text-xs opacity-80">{g.schedule_start} - {g.schedule_end} • {g.level}</p>
                      </div>
                      <span className={`text-xs font-bold px-2 py-1 rounded-lg ${
                        g.occupancy_percentage >= 90 ? 'bg-coral text-white' : 'bg-white/20'
                      }`}>
                        {g._count.enrollments}/{g.max_capacity}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <div className="bg-page-bg rounded-2xl p-5 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-text-sub">Plan</span>
                <span className="font-semibold text-text-title">{selectedPlan?.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-sub">Grupo</span>
                <span className="font-semibold text-text-title">{selectedGroup?.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-text-sub">Precio base</span>
                <span className="font-semibold text-text-title">${selectedPlan?.price}</span>
              </div>
              {discount?.amount > 0 && (
                <div className="flex justify-between text-sm text-teal">
                  <span>Descuento antigüedad ({discount.percentage}%)</span>
                  <span className="font-bold">-${discount.amount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-gray-200 pt-3 flex justify-between">
                <span className="font-bold text-text-title">Total a pagar</span>
                <span className="font-bold text-primary text-lg">${(selectedPlan?.price - (discount?.amount || 0)).toFixed(2)}</span>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {['Efectivo', 'Transferencia', 'Tarjeta'].map(m => (
                <button key={m} className="p-3 bg-page-bg rounded-xl text-sm font-medium hover:bg-primary-light/30 transition-all">
                  {m}
                </button>
              ))}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="text-center space-y-6 py-8">
            <div className="w-20 h-20 bg-teal rounded-full flex items-center justify-center mx-auto">
              <Check size={40} className="text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-text-title">¡Inscripción Completada!</h3>
              <p className="text-text-sub text-sm mt-2">El alumno ha sido registrado exitosamente</p>
            </div>
            <div className="bg-page-bg rounded-2xl p-4 inline-block">
              <p className="font-mono text-lg font-bold text-primary tracking-widest">{form.ci || 'ACAD-XXXXXX'}</p>
              <p className="text-xs text-text-sub mt-1">Código de barras generado</p>
            </div>
            <button className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl mx-auto font-medium hover:bg-primary/90 transition-all">
              <Printer size={18} /> Imprimir Tarjeta
            </button>
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden">
        {/* Header */}
        <div className="px-8 py-6 border-b border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-text-title">Nueva Inscripción</h2>
            <button onClick={onClose} className="text-text-sub hover:text-text-title">✕</button>
          </div>
          <div className="flex items-center gap-2">
            {steps.map((s, i) => (
              <React.Fragment key={s}>
                <div className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${
                  i <= step ? 'bg-primary text-white' : 'bg-page-bg text-text-sub'
                }`}>
                  {i < step ? <Check size={14} /> : i + 1}
                </div>
                <span className={`text-xs font-medium ${i <= step ? 'text-primary' : 'text-text-sub'}`}>{s}</span>
                {i < steps.length - 1 && <div className="w-8 h-0.5 bg-page-bg mx-1" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="px-8 py-6 max-h-[60vh] overflow-y-auto">
          {renderStep()}
        </div>

        {/* Footer */}
        {step < 3 && (
          <div className="flex items-center justify-between px-8 py-5 border-t border-gray-100">
            <button
              onClick={() => setStep(Math.max(0, step - 1))}
              disabled={step === 0}
              className="flex items-center gap-2 px-5 py-2.5 text-text-sub font-medium text-sm hover:bg-page-bg rounded-2xl transition-all disabled:opacity-30"
            >
              <ChevronLeft size={16} /> Atrás
            </button>
            {step === 2 ? (
              <button
                onClick={handleEnroll}
                disabled={loading || !selectedGroup}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all disabled:opacity-50 shadow-lg"
              >
                {loading ? 'Procesando...' : <><CreditCard size={16} /> Confirmar Pago</>}
              </button>
            ) : (
              <button
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all shadow-lg"
              >
                Siguiente <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
