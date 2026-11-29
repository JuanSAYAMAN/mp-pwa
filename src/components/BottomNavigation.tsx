import React from 'react';
import { Home, Calendar, Users, DollarSign, Database } from 'lucide-react';

export type TabType = 'inicio' | 'agenda' | 'clientes' | 'pagos' | 'conexion';

interface BottomNavigationProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  pendingEventsCount?: number;
  showConnection?: boolean;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onSelectTab,
  pendingEventsCount = 0,
  showConnection = true,
}) => {
  const tabs = [
    { id: 'inicio' as TabType, label: 'Inicio', icon: Home },
    { id: 'agenda' as TabType, label: 'Agenda', icon: Calendar, badge: pendingEventsCount > 0 ? pendingEventsCount : undefined },
    { id: 'clientes' as TabType, label: 'Clientes', icon: Users },
    { id: 'pagos' as TabType, label: 'Pagos', icon: DollarSign },
    { id: 'conexion' as TabType, label: 'Conexión', icon: Database },
  ].filter((tab) => (showConnection ? true : tab.id !== 'conexion'));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-zinc-950/95 backdrop-blur-lg border-t border-zinc-800/80 px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition duration-150 ${
                isActive
                  ? 'text-white'
                  : 'text-zinc-400 hover:text-zinc-200 active:scale-95'
              }`}
            >
              {/* Active indicator bar / glow */}
              {isActive && (
                <span className="absolute -top-1.5 w-6 h-0.5 rounded-full bg-[#1C469B]" />
              )}

              <div className="relative">
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isActive ? 'scale-110 text-[#2D68E2]' : ''
                  }`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {tab.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 min-w-[16px] h-4 rounded-full bg-[#E70006] text-white text-[9px] font-bold flex items-center justify-center">
                    {tab.badge}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] mt-1 tracking-tight font-medium ${
                  isActive ? 'text-white font-semibold' : 'text-zinc-400'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
