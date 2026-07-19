import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { TrendingUp, Users, DollarSign, AlertCircle, Gift, Clock, MessageCircle, ArrowUpRight } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';

const KPICard = ({ title, value, subtitle, icon: Icon, color, trend }: any) => (
  <div className="bg-white rounded-3xl p-6 shadow-card hover:shadow-card-hover transition-all duration-300">
    <div className="flex justify-between items-start mb-4">
      <div className={`w-12 h-12 ${color} rounded-2xl flex items-center justify-center`}>
        <Icon size={24} className="text-white" />
      </div>
      {trend && (
        <div className="flex items-center gap-1 text-teal text-sm font-semibold">
          <TrendingUp size={16} /> {trend}
        </div>
      )}
    </div>
    <h3 className="text-2xl font-bold text-text-title mb-1">{value}</h3>
    <p className="text-sm text-text-sub font-medium">{title}</p>
    <p className="text-xs text-text-sub/70 mt-1">{subtitle}</p>
  </div>
);

export const DashboardPage = () => {
  const [kpis, setKpis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useUIStore();

  useEffect(() => {
    apiClient.get('/reports/dashboard')
      .then(r => setKpis(r.data))
      .catch(() => addToast({ type: 'error', message: 'Error cargando dashboard' }))
      .finally(() => setLoading(false));

    const wsUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
    const socket = io(`${wsUrl}/access`);
    socket.on('people_inside', (count: number) => {
      setKpis((prev: any) => prev ? { ...prev, people_inside: count } : prev);
    });
    return () => { socket.disconnect(); };
  }, []);

  const openWhatsApp = (phone: string, message: string) => {
    const clean = phone?.replace(/\D/g, '') || '';
    const url = `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  if (loading) return <div className="flex items-center justify-center h-full text-text-sub">Cargando...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard title="Alumnos Activos" value={kpis?.active_students || 0} subtitle="Inscritos actualmente" icon={Users} color="bg-primary" />
        <KPICard title="Tasa de Asistencia" value={`${kpis?.attendance_rate || 0}%`} subtitle="Hoy" icon={TrendingUp} color="bg-teal" trend="+5%" />
        <KPICard title="Morosos" value={kpis?.overdue_count || 0} subtitle="Próximos a vencer: 5" icon={AlertCircle} color="bg-coral" />
        <KPICard title="Utilidad Neta" value={`$${(kpis?.net_profit || 0).toFixed(2)}`} subtitle="Este mes" icon={DollarSign} color="bg-primary-light text-primary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 shadow-card">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-text-title">Ingresos vs Costos</h3>
              <p className="text-sm text-text-sub">Mes actual</p>
            </div>
          </div>
          <div className="h-48 flex items-end justify-between gap-4 px-4">
            <div className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full max-w-[60px] bg-primary rounded-t-xl" style={{ height: `${Math.min((kpis?.monthly_revenue || 0) / 100, 100)}%` }} />
              <span className="text-xs text-text-sub">Ingresos</span>
              <span className="text-xs font-bold text-primary">${(kpis?.monthly_revenue || 0).toFixed(0)}</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full max-w-[60px] bg-coral rounded-t-xl" style={{ height: `${Math.min((kpis?.monthly_costs || 0) / 100, 100)}%` }} />
              <span className="text-xs text-text-sub">Costos</span>
              <span className="text-xs font-bold text-coral">${(kpis?.monthly_costs || 0).toFixed(0)}</span>
            </div>
            <div className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full max-w-[60px] bg-teal rounded-t-xl" style={{ height: `${Math.min((kpis?.net_profit || 0) / 100, 100)}%` }} />
              <span className="text-xs text-text-sub">Utilidad</span>
              <span className="text-xs font-bold text-teal">${(kpis?.net_profit || 0).toFixed(0)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary-light rounded-xl flex items-center justify-center">
              <Gift size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-title">Cumpleaños</h3>
              <p className="text-xs text-text-sub">Esta semana</p>
            </div>
          </div>
          
          <div className="space-y-3">
            {kpis?.weekly_birthdays?.length === 0 && (
              <p className="text-sm text-text-sub text-center py-4">No hay cumpleaños esta semana</p>
            )}
            {kpis?.weekly_birthdays?.map((b: any) => (
              <div key={b.id} className="flex items-center gap-3 p-3 rounded-2xl bg-page-bg hover:bg-primary-light/30 transition-all group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white font-bold text-sm">
                  {b.user.full_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-text-title truncate">{b.user.full_name}</p>
                  <p className="text-xs text-text-sub">{b.age} años • {b.enrollments[0]?.group?.name || 'Sin grupo'}</p>
                </div>
                <button 
                  onClick={() => openWhatsApp(b.user.phone || b.tutor_phone, `¡Feliz cumpleaños ${b.user.full_name}! 🎉 Te deseamos un día increíble en la Academia de Natación.`)}
                  className="opacity-0 group-hover:opacity-100 transition-all bg-teal text-white p-2 rounded-xl"
                >
                  <MessageCircle size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 shadow-card">
          <h3 className="text-lg font-bold text-text-title mb-4">Morosos / Próximos a Vencer</h3>
          <div className="space-y-3">
            {kpis?.upcoming_expirations?.length === 0 && (
              <p className="text-sm text-text-sub text-center py-4">Todo al día</p>
            )}
            {kpis?.upcoming_expirations?.map((e: any) => (
              <div key={e.id} className="flex items-center gap-3 p-3 rounded-2xl bg-page-bg">
                <div className="w-10 h-10 rounded-xl bg-coral/10 flex items-center justify-center text-coral font-bold text-sm">
                  {e.student.user.full_name.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-text-title">{e.student.user.full_name}</p>
                  <p className="text-xs text-text-sub">Vence: {new Date(e.end_date).toLocaleDateString()}</p>
                </div>
                <button 
                  onClick={() => openWhatsApp(e.student.user.phone || e.student.tutor_phone, `Hola, recordatorio de pago para ${e.student.user.full_name}. Su mensualidad vence el ${new Date(e.end_date).toLocaleDateString()}. ¡Gracias!`)}
                  className="bg-teal text-white p-2 rounded-xl hover:scale-105 transition-all"
                >
                  <MessageCircle size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-card">
          <h3 className="text-lg font-bold text-text-title mb-4">Personal en Instalaciones</h3>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-primary-light rounded-full flex items-center justify-center mx-auto mb-3">
                <Clock size={32} className="text-primary" />
              </div>
              <p className="text-3xl font-bold text-text-title">{kpis?.people_inside || 0}</p>
              <p className="text-sm text-text-sub">personas dentro</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
