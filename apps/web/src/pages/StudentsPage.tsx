import React, { useState, useEffect } from 'react';
import { Search, Plus, User, CreditCard, Calendar, AlertCircle, ChevronRight, Filter, ChevronLeft } from 'lucide-react';
import { apiClient } from '../api/client';
import { useUIStore } from '../store/ui.store';
import { useAuthStore, canAccess } from '../store/auth.store';

interface Student {
  id: string;
  user: { full_name: string; ci: string; phone: string; barcode: string };
  enrollments: any[];
}

export const StudentsPage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 12;
  const [loading, setLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => { setPage(1); }, [debouncedSearch, status]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get(`/academy/students?search=${debouncedSearch}&status=${status}&page=${page}&limit=${limit}`);
      setStudents(data.students);
      setTotalPages(data.totalPages || 1);
    } catch {
      addToast({ type: 'error', message: 'Error cargando alumnos' });
    }
    setLoading(false);
  };

  useEffect(() => { fetchStudents(); }, [debouncedSearch, status, page]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-title">Alumnos</h1>
          <p className="text-sm text-text-sub mt-1">Gestión de fichas, inscripciones y estado de cuenta</p>
        </div>
        {canAccess(user?.permissions, 'academy_students:create') && (
          <button className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-2xl font-medium text-sm hover:bg-primary/90 transition-all shadow-lg">
            <Plus size={18} /> Nuevo Alumno
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub" size={18} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, CI o teléfono..."
            className="w-full pl-11 pr-4 py-3 bg-white rounded-2xl shadow-card text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <div className="flex items-center gap-2 bg-white rounded-2xl shadow-card p-1">
          {[
            { key: 'all', label: 'Todos' },
            { key: 'active', label: 'Activos' },
            { key: 'inactive', label: 'Inactivos' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setStatus(f.key)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                status === f.key ? 'bg-primary text-white' : 'text-text-sub hover:bg-page-bg'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-text-sub">Cargando...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-text-sub">
          <User size={48} className="mb-4 opacity-40" />
          <p className="text-lg font-medium">No hay alumnos registrados</p>
        </div>
      ) : (
        <>
          {/* Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {students.map((s) => (
              <div
                key={s.id}
                onClick={() => setSelectedStudent(s)}
                className="bg-white rounded-3xl p-5 shadow-card hover:shadow-card-hover transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-light flex items-center justify-center text-white font-bold text-lg">
                    {s.user.full_name.charAt(0)}
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    s.enrollments.length > 0 ? 'bg-teal/10 text-teal' : 'bg-text-sub/10 text-text-sub'
                  }`}>
                    {s.enrollments.length > 0 ? 'Activo' : 'Sin inscripción'}
                  </span>
                </div>
                <h3 className="font-bold text-text-title mb-1">{s.user.full_name}</h3>
                <p className="text-xs text-text-sub mb-3">CI: {s.user.ci}</p>
                <div className="flex items-center gap-4 text-xs text-text-sub">
                  <span className="flex items-center gap-1"><Calendar size={12} /> {s.enrollments[0]?.group?.name || '—'}</span>
                  <span className="flex items-center gap-1"><CreditCard size={12} /> {s.enrollments[0]?.plan?.name || '—'}</span>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                  {canAccess(user?.permissions, 'academy_students:update') && (
                    <button className="text-xs text-primary font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
                      Ver ficha <ChevronRight size={14} />
                    </button>
                  )}
                  <span className="text-[10px] text-text-sub font-mono">{s.user.barcode}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="flex items-center gap-1 px-4 py-2 bg-white rounded-2xl shadow-card text-sm font-medium text-text-title hover:bg-page-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} /> Anterior
            </button>
            <span className="text-sm text-text-sub">
              Página {page} de {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="flex items-center gap-1 px-4 py-2 bg-white rounded-2xl shadow-card text-sm font-medium text-text-title hover:bg-page-bg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente <ChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
