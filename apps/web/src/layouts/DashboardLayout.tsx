import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, DoorOpen, Receipt, CreditCard, 
  FileText, Settings, LogOut, Search, Bell, ChevronDown 
} from 'lucide-react';
import { useAuthStore } from '../store/auth.store';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: Users, label: 'Alumnos', path: '/students' },
  { icon: DoorOpen, label: 'Turnos', path: '/shifts' },
  { icon: Receipt, label: 'Costos', path: '/costs' },
  { icon: CreditCard, label: 'Liquidaciones', path: '/payroll' },
  { icon: FileText, label: 'Reportes', path: '/reports' },
  { icon: Settings, label: 'Configuración', path: '/settings' },
];

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  return (
    <div className="flex h-screen w-screen bg-page-bg font-sans overflow-hidden">
      <aside className={`flex flex-col bg-primary transition-all duration-300 rounded-r-3xl shadow-2xl ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="flex items-center gap-3 px-6 py-8">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
            <div className="w-5 h-5 bg-white rounded-full" />
          </div>
          {sidebarOpen && <span className="text-white font-bold text-lg tracking-tight">Academia</span>}
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {menuItems.map((item) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-200 group
                ${location.pathname === item.path 
                  ? 'bg-white text-primary shadow-lg' 
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
            >
              <item.icon size={20} strokeWidth={location.pathname === item.path ? 2.5 : 2} />
              {sidebarOpen && <span className="font-medium text-sm">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="p-4 mb-4">
          <button 
            onClick={() => { logout(); navigate('/login'); }}
            className="flex items-center gap-3 px-4 py-3 text-white/70 hover:text-white hover:bg-white/10 rounded-2xl w-full transition-all"
          >
            <LogOut size={20} />
            {sidebarOpen && <span className="font-medium text-sm">Salir</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between px-8 py-6 bg-page-bg">
          <h1 className="text-2xl font-bold text-text-title">
            {menuItems.find(m => m.path === location.pathname)?.label || 'Dashboard'}
          </h1>
          
          <div className="flex items-center gap-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub" size={18} />
              <input 
                type="text" 
                placeholder="Buscar..."
                className="pl-11 pr-4 py-2.5 bg-white rounded-2xl shadow-card w-64 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <button className="relative p-2.5 bg-white rounded-2xl shadow-card hover:shadow-card-hover transition-all">
              <Bell size={20} className="text-text-sub" />
              <span className="absolute top-2 right-2.5 w-2 h-2 bg-coral rounded-full" />
            </button>
            <div className="flex items-center gap-3 bg-white pl-2 pr-4 py-1.5 rounded-2xl shadow-card">
              <div className="w-9 h-9 rounded-xl bg-primary-light flex items-center justify-center text-primary font-bold text-sm">
                {user?.full_name?.charAt(0) || 'A'}
              </div>
              <div className="text-left">
                <p className="text-sm font-semibold text-text-title">{user?.full_name || 'Admin'}</p>
                <p className="text-xs text-text-sub">{user?.role || 'Super Admin'}</p>
              </div>
              <ChevronDown size={16} className="text-text-sub" />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-8 pb-8">
          {children}
        </div>
      </main>
    </div>
  );
};
