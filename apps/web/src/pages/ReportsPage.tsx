import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Calendar } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';

export const ReportsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('income');
  const [data, setData] = useState<any>(null);
  const [growth, setGrowth] = useState<any[]>([]);
  const [occupancy, setOccupancy] = useState<any[]>([]);
  const [loading, setLoading] = useState({ income: false, growth: false, occupancy: false });
  const { addToast } = useUIStore();

  useEffect(() => {
    setLoading(prev => ({ ...prev, growth: true, occupancy: true }));
    Promise.all([
      apiClient.get('/reports/growth'),
      apiClient.get('/reports/occupancy')
    ]).then(([gRes, oRes]) => {
      setGrowth(gRes.data);
      setOccupancy(oRes.data);
    }).finally(() => setLoading(prev => ({ ...prev, growth: false, occupancy: false })));
  }, []);

  const fetchIncome = async () => {
    setLoading(prev => ({ ...prev, income: true }));
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const end = now.toISOString();
    try {
      const { data } = await apiClient.get(`/reports/income?start=${start}&end=${end}`);
      setData(data);
    } finally {
      setLoading(prev => ({ ...prev, income: false }));
    }
  };

  useEffect(() => { if (activeTab === 'income') fetchIncome(); }, [activeTab]);

  const tabs = [
    { key: 'income', label: 'Ingresos' },
    { key: 'growth', label: 'Crecimiento' },
    { key: 'occupancy', label: 'Ocupación' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Reportes</h1>
          <p className="text-sm text-text-sub">Análisis y estadísticas de la academia</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 bg-page-bg text-text-title rounded-2xl font-medium text-sm hover:bg-primary-light/30 transition-all">
          <Download size={16} /> Exportar
        </button>
      </div>

      <div className="flex gap-2 bg-white rounded-2xl shadow-card p-1 w-fit">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${activeTab === t.key ? 'bg-primary text-white' : 'text-text-sub hover:bg-page-bg'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'income' && (
        loading.income ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-text-sub">Cargando...</p>
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center justify-center h-64 text-text-sub">
            <BarChart3 size={48} className="mb-4 opacity-40" />
            <p className="text-lg font-medium">No hay ingresos en el período actual</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 shadow-card">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              <div className="p-4 bg-page-bg rounded-2xl">
                <p className="text-xs text-text-sub uppercase font-medium">Total Ingresos</p>
                <p className="text-2xl font-bold text-teal mt-1">${data.total.toFixed(2)}</p>
              </div>
              <div className="p-4 bg-page-bg rounded-2xl">
                <p className="text-xs text-text-sub uppercase font-medium">Total Descuentos</p>
                <p className="text-2xl font-bold text-coral mt-1">${data.total_discount.toFixed(2)}</p>
              </div>
              <div className="p-4 bg-page-bg rounded-2xl">
                <p className="text-xs text-text-sub uppercase font-medium">Pagos Procesados</p>
                <p className="text-2xl font-bold text-primary mt-1">{data.count}</p>
              </div>
            </div>
            <h4 className="font-bold text-text-title mb-3">Por Plan</h4>
            <div className="space-y-3">
              {Object.entries(data.by_plan).map(([plan, amount]: [string, any]) => (
                <div key={plan} className="flex items-center gap-4">
                  <span className="w-32 text-sm font-medium text-text-title">{plan}</span>
                  <div className="flex-1 h-3 bg-page-bg rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min((amount / data.total) * 100, 100)}%` }} />
                  </div>
                  <span className="w-20 text-sm font-bold text-right">${Number(amount).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {activeTab === 'growth' && (
        loading.growth ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-text-sub">Cargando...</p>
          </div>
        ) : growth.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-text-sub">
            <BarChart3 size={48} className="mb-4 opacity-40" />
            <p className="text-lg font-medium">No hay datos de crecimiento disponibles</p>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-6 shadow-card">
            <h3 className="font-bold text-text-title mb-4">Crecimiento de Alumnos (Últimos 12 meses)</h3>
            <div className="flex items-end gap-3 h-64 px-4">
              {growth.map((g: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full max-w-[40px] bg-primary rounded-t-xl transition-all hover:bg-primary/80" style={{ height: `${Math.max(g.enrollments * 10, 10)}px` }} />
                  <span className="text-xs text-text-sub font-medium">{g.month}</span>
                  <span className="text-xs font-bold text-text-title">{g.enrollments}</span>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {activeTab === 'occupancy' && (
        loading.occupancy ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-text-sub">Cargando...</p>
          </div>
        ) : occupancy.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-text-sub">
            <BarChart3 size={48} className="mb-4 opacity-40" />
            <p className="text-lg font-medium">No hay datos de ocupación disponibles</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {occupancy.map((g: any) => (
              <div key={g.name} className="bg-white rounded-3xl p-5 shadow-card">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-bold text-text-title">{g.name}</h4>
                  <span className={`text-xs font-bold px-2 py-1 rounded-lg ${g.percentage >= 90 ? 'bg-coral/10 text-coral' : 'bg-teal/10 text-teal'}`}>
                    {g.percentage}%
                  </span>
                </div>
                <div className="h-3 bg-page-bg rounded-full overflow-hidden mb-2">
                  <div className={`h-full rounded-full ${g.percentage >= 90 ? 'bg-coral' : 'bg-primary'}`} style={{ width: `${g.percentage}%` }} />
                </div>
                <p className="text-xs text-text-sub">{g.occupied} de {g.capacity} alumnos</p>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};
