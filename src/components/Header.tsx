import React from 'react';
import { AppUser, ConnectionState } from '../types';
import { RefreshCw, Users, Shield, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface HeaderProps {
  currentUser: AppUser;
  onSwitchUser: (user: AppUser) => void;
  users: AppUser[];
  connectionStatus: ConnectionState;
  lastSync: string | null;
  onRefresh: () => void;
  isRefreshing: boolean;
  isDemoMode: boolean;
  onOpenConnectionModal: () => void;
  isAuthenticated: boolean;
  onOpenLogin: (defaultUser?: 'juan_david' | 'alicia') => void;
  onLogout: () => void;
  showConnection?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onSwitchUser,
  users,
  connectionStatus,
  lastSync,
  onRefresh,
  isRefreshing,
  isDemoMode,
  onOpenConnectionModal,
  isAuthenticated,
  onOpenLogin,
  onLogout,
  showConnection = true,
}) => {
  const isOnline = useOnlineStatus();
  const [showUserMenu, setShowUserMenu] = React.useState(false);

  const getStatusBadge = () => {
    if (isDemoMode) {
      if (!showConnection) {
        return (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 cursor-default select-none"
            title="Modo Muestra"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span>Modo Muestra</span>
          </div>
        );
      }
      return (
        <button
          onClick={onOpenConnectionModal}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 transition"
          title="Mostrando datos de prueba visual. Clic para conectar Agenda MP real."
        >
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Modo Muestra</span>
        </button>
      );
    }

    switch (connectionStatus) {
      case 'connected':
        if (!showConnection) {
          return (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-[#63B21F] border border-emerald-500/30 cursor-default select-none"
              title="Conexión en vivo con Agenda MP"
            >
              <span className="w-2 h-2 rounded-full bg-[#63B21F]" />
              <span>Conectada</span>
            </div>
          );
        }
        return (
          <button
            onClick={onOpenConnectionModal}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-[#63B21F] border border-emerald-500/30 hover:bg-emerald-500/25 transition"
            title="Conexión en vivo con Agenda MP"
          >
            <span className="w-2 h-2 rounded-full bg-[#63B21F]" />
            <span>Conectada</span>
          </button>
        );
      case 'disconnected':
        if (!showConnection) {
          return (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-[#E70006] border border-red-500/30 cursor-default select-none"
              title="Error de enlace con Agenda MP"
            >
              <span className="w-2 h-2 rounded-full bg-[#E70006]" />
              <span>Desconectada</span>
            </div>
          );
        }
        return (
          <button
            onClick={onOpenConnectionModal}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-[#E70006] border border-red-500/30 hover:bg-red-500/25 transition"
            title="Error de enlace con Agenda MP"
          >
            <span className="w-2 h-2 rounded-full bg-[#E70006]" />
            <span>Desconectada</span>
          </button>
        );
      case 'pending':
      default:
        if (!showConnection) {
          return (
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700 cursor-default select-none"
              title="Agenda MP aún no está vinculada"
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span>Sin Configurar</span>
            </div>
          );
        }
        return (
          <button
            onClick={onOpenConnectionModal}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 transition"
            title="Agenda MP aún no está vinculada. Clic para configurar."
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Sin Configurar</span>
          </button>
        );
    }
  };

  return (
    <>
      {!isOnline && (
        <div className="bg-amber-600 text-white text-xs px-4 py-2 flex flex-wrap items-center justify-center gap-1.5 font-medium shadow-md">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Sin conexión — mostrando datos guardados</span>
          {lastSync && (
            <span className="opacity-95 font-semibold">
              • Última actualización: {new Date(lastSync).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })} {new Date(lastSync).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      {isDemoMode && (
        <div className="bg-amber-500/20 border-b border-amber-500/30 px-3 py-1 text-center text-xs text-amber-300 font-medium flex items-center justify-center gap-2">
          <span>⚠️ Datos de demostración activos para evaluar la interfaz.</span>
          {showConnection && (
            <button
              onClick={onOpenConnectionModal}
              className="underline font-bold hover:text-white"
            >
              Vincular Agenda MP real
            </button>
          )}
        </div>
      )}

      <header className="sticky top-0 z-40 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-900 to-black border border-zinc-700 flex items-center justify-center shadow-md relative overflow-hidden group">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 rounded-full border border-[#1C469B]/40 group-hover:scale-110 transition" />
                <div className="absolute w-3 h-3 rounded-full bg-[#E70006]/80" />
              </div>
            </div>
            <div>
              <span className="font-black tracking-wider text-base text-white">MEGAPIXEL</span>
              <p className="text-[10px] text-zinc-400 tracking-wider uppercase font-medium">Audiovisual Studio</p>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2">
            {getStatusBadge()}

            {/* Sync Button */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition active:scale-95 disabled:opacity-50"
              title={lastSync ? `Última sincronización: ${new Date(lastSync).toLocaleTimeString('es-MX')}` : 'Sincronizar'}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#1C469B]' : ''}`} />
            </button>

            {/* User Profile Selector & Authentication Control */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition"
                >
                  <div className="relative">
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-[#1C469B] to-[#E70006] flex items-center justify-center text-[10px] font-black text-white">
                      {currentUser.name.charAt(0)}
                    </div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#63B21F] border border-zinc-950" title="Sesión activa" />
                  </div>
                  <span className="text-xs font-semibold text-zinc-200 hidden sm:inline">{currentUser.name}</span>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-60 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3 py-2 border-b border-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#63B21F]" />
                        <p className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Sesión Autenticada</p>
                      </div>
                      <p className="text-sm font-bold text-white mt-0.5">{currentUser.name}</p>
                      <p className="text-xs text-zinc-400">{currentUser.role}</p>
                    </div>

                    <div className="py-1">
                      <p className="px-3 py-1 text-[10px] font-semibold text-zinc-400">Cambiar de usuario:</p>
                      {users.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => {
                            setShowUserMenu(false);
                            if (currentUser.id !== u.id) {
                              onOpenLogin(u.id);
                            }
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between transition ${
                            currentUser.id === u.id
                              ? 'bg-[#1C469B]/20 text-[#2D68E2] font-bold'
                              : 'text-zinc-300 hover:bg-zinc-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${currentUser.id === u.id ? 'bg-[#2D68E2]' : 'bg-zinc-600'}`} />
                            <span>{u.name}</span>
                          </div>
                          <span className="text-[10px] text-zinc-400">
                            {currentUser.id === u.id ? 'Activo' : 'Ingresar'}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="border-t border-zinc-800 pt-1 mt-1 space-y-0.5">
                      {showConnection && (
                        <button
                          onClick={() => {
                            setShowUserMenu(false);
                            onOpenConnectionModal();
                          }}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 flex items-center gap-2"
                        >
                          <Shield className="w-3.5 h-3.5 text-[#1C469B]" />
                          <span>Configurar Agenda MP</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          onLogout();
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 flex items-center gap-2 font-medium"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Cerrar sesión segura</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={() => onOpenLogin()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C469B] hover:bg-[#2D68E2] text-white text-xs font-bold shadow-md transition active:scale-95"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Iniciar Sesión</span>
              </button>
            )}
          </div>
        </div>
      </header>
    </>
  );
};
