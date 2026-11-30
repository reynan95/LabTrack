import { useEffect, useState } from 'react';
import {
  ClipboardList,
  Cpu,
  Laptop,
  Menu,
  PlusCircle,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';

const NAV_ITEMS = [
  {
    to: '/emprestimos',
    label: 'Empréstimos',
    icon: ClipboardList,
    end: true,
  },
  {
    to: '/emprestimos/novo',
    label: 'Novo Empréstimo',
    icon: PlusCircle,
    end: true,
  },
  {
    to: '/equipamentos',
    label: 'Equipamentos',
    icon: Laptop,
    end: true,
  },
  {
    to: '/solicitantes',
    label: 'Solicitantes',
    icon: Users,
    end: true,
  },
];

function SidebarContent({ onNavigate }) {
  return (
    <div className="flex flex-col h-full bg-white">
      {/* Identidade LabTrack */}
      <div className="flex items-center gap-3 pl-5 pr-11 lg:pr-5 h-16 border-b border-slate-200 shrink-0">
        <div className="w-9 h-9 rounded-lg bg-brand text-white flex items-center justify-center shadow-sm shrink-0">
          <Cpu className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <span className="block text-base font-bold tracking-tight text-ink leading-tight">
            LabTrack
          </span>
          <span className="block text-[11px] font-medium text-ink-muted truncate">
            Laboratório de Informática
          </span>
        </div>
      </div>

      {/* Navegacao principal */}
      <nav aria-label="Navegação principal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 pb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.07em] text-ink-muted">
          Operação
        </p>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150',
                isActive
                  ? 'bg-brand-soft text-brand border border-brand-border/70'
                  : 'text-ink-secondary border border-transparent hover:bg-slate-100 hover:text-ink',
              ].join(' ')
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Resumo discreto de politica do laboratorio */}
      <div className="px-4 py-3.5 border-t border-slate-200 bg-slate-50/70">
        <p className="font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          Regras de Retirada
        </p>
        <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
          Aluno: máx. 1 · prazo 2 dias
          <br />
          Professor: máx. 3 · prazo 7 dias
        </p>
      </div>
    </div>
  );
}

/**
 * Shell responsivo com sidebar fixa de 240px em desktop e drawer em telas menores.
 */
export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Sidebar fixa desktop (240px) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col border-r border-slate-200 bg-white z-30">
        <SidebarContent />
      </aside>

      {/* Barra superior mobile/tablet */}
      <header className="sticky top-0 z-30 flex items-center justify-between h-14 px-4 bg-white border-b border-slate-200 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand text-white flex items-center justify-center">
            <Cpu className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight text-ink">LabTrack</span>
            <span className="ml-2 text-xs text-ink-muted hidden sm:inline">
              Laboratório de Informática
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu de navegação"
          aria-expanded={mobileMenuOpen}
          className="p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Drawer mobile */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-64 max-w-[80vw] h-full bg-white border-r border-slate-200 shadow-modal z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fechar menu de navegação"
              className="absolute top-3.5 right-3 z-20 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-slate-100"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Conteudo principal */}
      <div className="lg:pl-60">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
