import React, { useState, useEffect } from 'react';
import { MessageSquare, Save, Plus } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';
import { useAuthStore, canAccess } from '../store/auth.store';

export const SettingsPage: React.FC = () => {
  const [templates, setTemplates] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  useEffect(() => {
    setLoading(true);
    apiClient.get('/settings/templates').then(r => setTemplates(r.data)).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      await apiClient.post('/settings/templates', editing);
      addToast({ type: 'success', title: 'Plantilla Guardada', message: '' });
      const { data } = await apiClient.get('/settings/templates');
      setTemplates(data);
      setEditing(null);
    } catch (error: any) {
      addToast({ type: 'error', message: error.response?.data?.message });
    }
  };

  const startEdit = (template?: any) => {
    setEditing(template || { code: '', name: '', message: '', placeholders: [], is_active: true });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Configuración</h1>
          <p className="text-sm text-text-sub">Plantillas de mensajes para WhatsApp</p>
        </div>
        {canAccess(user?.permissions, 'settings:update') && (
          <button onClick={() => startEdit()} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-2xl font-medium text-sm shadow-lg">
            <Plus size={18} /> Nueva Plantilla
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-text-sub">Cargando...</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-text-sub">
          <MessageSquare size={48} className="mb-4 opacity-40" />
          <p className="text-lg font-medium">No hay plantillas</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {templates.map(t => (
            <div key={t.id} className="bg-white rounded-3xl p-6 shadow-card hover:shadow-card-hover transition-all">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-primary-light rounded-xl flex items-center justify-center">
                  <MessageSquare size={20} className="text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-text-title">{t.name}</h3>
                  <p className="text-xs text-text-sub font-mono">{t.code}</p>
                </div>
                <span className={`ml-auto text-xs font-bold px-2 py-1 rounded-lg ${t.is_active ? 'bg-teal/10 text-teal' : 'bg-text-sub/10 text-text-sub'}`}>
                  {t.is_active ? 'Activa' : 'Inactiva'}
                </span>
              </div>
              <div className="bg-page-bg rounded-2xl p-4 mb-4">
                <p className="text-sm text-text-title whitespace-pre-wrap">{t.message}</p>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {t.placeholders?.map((p: string) => (
                  <span key={p} className="px-2 py-1 bg-primary-light/30 text-primary text-xs font-medium rounded-lg">{`{${p}}`}</span>
                ))}
              </div>
              <button onClick={() => startEdit(t)} className="w-full py-2.5 bg-page-bg rounded-2xl text-sm font-medium text-text-title hover:bg-primary-light/30 transition-all">
                Editar
              </button>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-lg w-full mx-4">
            <h3 className="text-xl font-bold text-text-title mb-4">{editing.id ? 'Editar' : 'Nueva'} Plantilla</h3>
            <div className="space-y-4">
              <input value={editing.code} onChange={e => setEditing({...editing, code: e.target.value})} placeholder="Código (ej: BIRTHDAY)" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm font-mono" />
              <input value={editing.name} onChange={e => setEditing({...editing, name: e.target.value})} placeholder="Nombre" className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm" />
              <textarea value={editing.message} onChange={e => setEditing({...editing, message: e.target.value})} placeholder="Mensaje. Usa {name}, {age}, {group}..." rows={4} className="w-full px-4 py-3 bg-page-bg rounded-2xl text-sm resize-none" />
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={editing.is_active} onChange={e => setEditing({...editing, is_active: e.target.checked})} className="w-4 h-4 rounded" />
                <span className="text-sm text-text-sub">Activa</span>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setEditing(null)} className="flex-1 py-3 bg-page-bg rounded-2xl font-medium text-sm">Cancelar</button>
              <button onClick={handleSave} className="flex-1 py-3 bg-primary text-white rounded-2xl font-medium text-sm flex items-center justify-center gap-2">
                <Save size={16} /> Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
