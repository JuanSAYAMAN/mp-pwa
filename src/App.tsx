import React, { useState, useEffect, useCallback } from 'react';
import {
  AppUser,
  ConnectionState,
  Evento,
  Cita,
  Nota,
  ConfigAgendaMP,
  ServerStatusResponse,
} from './types';
import { Header } from './components/Header';
import { BottomNavigation, TabType } from './components/BottomNavigation';
import { EventDetailModal } from './components/EventDetailModal';
import { AuthModal } from './components/AuthModal';
import { InicioView } from './views/InicioView';
import { AgendaView } from './views/AgendaView';
import { ClientesView } from './views/ClientesView';
import { PagosView } from './views/PagosView';
import { ConexionView } from './views/ConexionView';
import {
  AgendaMpService,
  DEMO_PREVIEW_DATA,
  saveOfflineCache,
  getOfflineCache,
} from './services/agendaMpService';

const USERS: AppUser[] = [
  {
    id: 'juan_david',
    name: 'Juan David',
    role: 'Director / Propietario',
    email: 'juandavidsamu96@gmail.com',
  },
  {
    id: 'alicia',
    name: 'Alicia',
    role: 'Coordinadora de Producción',
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('inicio');
  const [currentUser, setCurrentUser] = useState<AppUser>(() => {
    const saved = localStorage.getItem('mp_user_id');
    return USERS.find((u) => u.id === saved) || USERS[0];
  });

  // Real server-side session state
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalUser, setAuthModalUser] = useState<'juan_david' | 'alicia'>('juan_david');

  const [connectionStatus, setConnectionStatus] = useState<ConnectionState>('pending');
  const [serverStatus, setServerStatus] = useState<ServerStatusResponse | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    return localStorage.getItem('mp_demo_mode') === 'true';
  });

  // Business data
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [citas, setCitas] = useState<Cita[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [config, setConfig] = useState<ConfigAgendaMP>({});

  // Modal inspection
  const [selectedEvento, setSelectedEvento] = useState<Evento | null>(null);

  // Fetch status and data (only when authenticated or in demo mode or offline with cache)
  const loadData = useCallback(async (force = false) => {
    setIsRefreshing(true);
    try {
      if (isDemoMode) {
        setEventos(DEMO_PREVIEW_DATA.eventos);
        setCitas(DEMO_PREVIEW_DATA.citas);
        setNotas(DEMO_PREVIEW_DATA.notas);
        setConfig(DEMO_PREVIEW_DATA.config);
        setConnectionStatus('connected');
        setLastSync(new Date().toISOString());
        setIsRefreshing(false);
        return;
      }

      // 1. Check if device is offline
      const isCurrentlyOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
      if (!isCurrentlyOnline) {
        const cached = getOfflineCache();
        if (cached && cached.eventos.length > 0) {
          setEventos(cached.eventos);
          setCitas(cached.citas);
          setNotas(cached.notas);
          setConfig(cached.config);
          setConnectionStatus('connected');
          setLastSync(cached.lastSync);
          setIsRefreshing(false);
          return;
        }
      }

      // 2. If not authenticated, verify server session
      const session = await AgendaMpService.checkSession();
      if (!session.authenticated || !session.user) {
        // If offline and we had a prior session user stored, load saved offline data
        if (!isCurrentlyOnline && localStorage.getItem('mp_user_id')) {
          const cached = getOfflineCache();
          if (cached && cached.eventos.length > 0) {
            setEventos(cached.eventos);
            setCitas(cached.citas);
            setNotas(cached.notas);
            setConfig(cached.config);
            setConnectionStatus('connected');
            setLastSync(cached.lastSync);
            setIsAuthenticated(true);
            setIsRefreshing(false);
            return;
          }
        }

        setIsAuthenticated(false);
        setEventos([]);
        setCitas([]);
        setNotas([]);
        setConfig({});
        setConnectionStatus('pending');
        setIsRefreshing(false);
        return;
      }

      setIsAuthenticated(true);
      setCurrentUser(session.user);

      const status = await AgendaMpService.getStatus();
      setServerStatus(status);

      if (status.configured) {
        const live = await AgendaMpService.fetchLiveAgenda(force);
        if (live.ok && live.data) {
          setEventos(live.data.eventos);
          setCitas(live.data.citas);
          setNotas(live.data.notas);
          setConfig(live.data.config);
          setConnectionStatus('connected');
          setLastSync(live.lastSync);
          // Persist only real data in offline storage (no secrets)
          saveOfflineCache(live.data, live.lastSync);
        } else {
          // Fall back to offline storage if live request failed
          const cached = getOfflineCache();
          if (cached && cached.eventos.length > 0) {
            setEventos(cached.eventos);
            setCitas(cached.citas);
            setNotas(cached.notas);
            setConfig(cached.config);
            setConnectionStatus('connected');
            setLastSync(cached.lastSync);
          } else {
            setConnectionStatus('disconnected');
          }
        }
      } else {
        setConnectionStatus('pending');
        setEventos([]);
        setCitas([]);
        setNotas([]);
        setConfig({});
      }
    } catch (err: any) {
      console.error('[MEGAPIXEL] Error al cargar:', err);
      // Fallback to offline cache on network error
      const cached = getOfflineCache();
      if (cached && cached.eventos.length > 0) {
        setEventos(cached.eventos);
        setCitas(cached.citas);
        setNotas(cached.notas);
        setConfig(cached.config);
        setConnectionStatus('connected');
        setLastSync(cached.lastSync);
      } else if (!isDemoMode) {
        setConnectionStatus('disconnected');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isDemoMode]);

  // Initial session check
  useEffect(() => {
    const initSession = async () => {
      const isCurrentlyOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const session = await AgendaMpService.checkSession();
      if (session.authenticated && session.user) {
        setIsAuthenticated(true);
        setCurrentUser(session.user);
        await loadData();
      } else if (!isCurrentlyOnline && localStorage.getItem('mp_user_id')) {
        // Device is offline but user was previously authenticated: consult saved offline data
        const cached = getOfflineCache();
        if (cached && cached.eventos.length > 0) {
          setIsAuthenticated(true);
          const savedUserId = localStorage.getItem('mp_user_id');
          const savedUser = USERS.find((u) => u.id === savedUserId) || USERS[0];
          setCurrentUser(savedUser);
          setEventos(cached.eventos);
          setCitas(cached.citas);
          setNotas(cached.notas);
          setConfig(cached.config);
          setConnectionStatus('connected');
          setLastSync(cached.lastSync);
        } else {
          setIsAuthenticated(false);
          setIsAuthModalOpen(true);
        }
      } else {
        setIsAuthenticated(false);
        if (isDemoMode) {
          setEventos(DEMO_PREVIEW_DATA.eventos);
          setCitas(DEMO_PREVIEW_DATA.citas);
          setNotas(DEMO_PREVIEW_DATA.notas);
          setConfig(DEMO_PREVIEW_DATA.config);
          setConnectionStatus('connected');
        } else {
          setIsAuthModalOpen(true);
        }
      }
    };
    initSession();
  }, [isDemoMode, loadData]);

  // When internet connection is restored, keep reload button ready and gently re-sync
  useEffect(() => {
    const handleOnline = () => {
      if (isAuthenticated && !isDemoMode) {
        loadData(true);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [isAuthenticated, isDemoMode, loadData]);

  // Open login modal for specific user
  const handleOpenLogin = (targetUser: 'juan_david' | 'alicia' = 'juan_david') => {
    setAuthModalUser(targetUser);
    setIsAuthModalOpen(true);
  };

  // Callback when authentication succeeds
  const handleAuthenticated = (user: AppUser) => {
    setIsAuthenticated(true);
    setCurrentUser(user);
    localStorage.setItem('mp_user_id', user.id);
    setIsAuthModalOpen(false);
    loadData(true);
  };

  // Logout handler
  const handleLogout = async () => {
    await AgendaMpService.logout();
    setIsAuthenticated(false);
    setEventos([]);
    setCitas([]);
    setNotas([]);
    setConfig({});
    setServerStatus(null);
    setConnectionStatus('pending');
    if (!isDemoMode) {
      setIsAuthModalOpen(true);
    }
  };

  // Demo mode toggle
  const handleToggleDemoMode = (enabled: boolean) => {
    setIsDemoMode(enabled);
    localStorage.setItem('mp_demo_mode', enabled ? 'true' : 'false');
    if (enabled) {
      setEventos(DEMO_PREVIEW_DATA.eventos);
      setCitas(DEMO_PREVIEW_DATA.citas);
      setNotas(DEMO_PREVIEW_DATA.notas);
      setConfig(DEMO_PREVIEW_DATA.config);
      setConnectionStatus('connected');
      setIsAuthModalOpen(false);
    } else {
      setEventos([]);
      setCitas([]);
      setNotas([]);
      setConfig({});
      if (isAuthenticated) {
        loadData(true);
      } else {
        setIsAuthModalOpen(true);
      }
    }
  };

  // Configure connection (requires server authentication)
  const handleSaveConfig = async (scriptUrl: string, authToken: string) => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return { ok: false, error: 'Debes iniciar sesión para configurar Agenda MP.' };
    }
    const res = await AgendaMpService.configure(scriptUrl, authToken);
    if (res.ok) {
      setIsDemoMode(false);
      localStorage.setItem('mp_demo_mode', 'false');
      await loadData(true);
    }
    return res;
  };

  // Disconnect (requires server authentication)
  const handleDisconnect = async () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    await AgendaMpService.disconnect();
    setEventos([]);
    setCitas([]);
    setNotas([]);
    setConfig({});
    setConnectionStatus('pending');
    await loadData();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-[#E70006] selection:text-white">
      {/* Top Header */}
      <Header
        currentUser={currentUser}
        onSwitchUser={(user) => handleOpenLogin(user.id)}
        users={USERS}
        connectionStatus={connectionStatus}
        lastSync={lastSync}
        onRefresh={() => loadData(true)}
        isRefreshing={isRefreshing}
        isDemoMode={isDemoMode}
        onOpenConnectionModal={() => setActiveTab('conexion')}
        isAuthenticated={isAuthenticated}
        onOpenLogin={(targetUser) => handleOpenLogin(targetUser || currentUser.id)}
        onLogout={handleLogout}
        showConnection={currentUser.id === 'juan_david'}
      />

      {/* Main View Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6">
        {activeTab === 'inicio' && (
          <InicioView
            eventos={eventos}
            citas={citas}
            currentUser={currentUser}
            connectionStatus={connectionStatus}
            isDemoMode={isDemoMode}
            onNavigate={(tab) => setActiveTab(tab)}
            onSelectEvento={(e) => setSelectedEvento(e)}
            onOpenConexion={() => setActiveTab('conexion')}
          />
        )}

        {activeTab === 'agenda' && (
          <AgendaView
            eventos={eventos}
            citas={citas}
            onSelectEvento={(e) => setSelectedEvento(e)}
          />
        )}

        {activeTab === 'clientes' && (
          <ClientesView
            eventos={eventos}
            onSelectEvento={(e) => setSelectedEvento(e)}
          />
        )}

        {activeTab === 'pagos' && (
          <PagosView
            eventos={eventos}
            onSelectEvento={(e) => setSelectedEvento(e)}
          />
        )}

        {activeTab === 'conexion' && (
          <ConexionView
            serverStatus={serverStatus}
            connectionStatus={connectionStatus}
            isDemoMode={isDemoMode}
            onToggleDemoMode={handleToggleDemoMode}
            onSaveConfig={handleSaveConfig}
            onDisconnect={handleDisconnect}
            onRefreshData={() => loadData(true)}
            isRefreshing={isRefreshing}
            isAuthenticated={isAuthenticated}
            onOpenLogin={() => handleOpenLogin(currentUser.id)}
          />
        )}
      </main>

      {/* Event Details Sheet / Modal */}
      <EventDetailModal
        evento={selectedEvento}
        onClose={() => setSelectedEvento(null)}
        citas={citas}
        notas={notas}
        currentUser={currentUser}
      />

      {/* Real Server Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
        defaultUserId={authModalUser}
        users={USERS}
        onActivateDemoMode={() => handleToggleDemoMode(true)}
        canDismiss={isDemoMode || eventos.length > 0}
      />

      {/* Android Mobile Bottom Navigation */}
      <BottomNavigation
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        pendingEventsCount={
          eventos.filter((e) => e.fechaEvento >= new Date().toISOString().substring(0, 10)).length
        }
        showConnection={currentUser.id === 'juan_david'}
      />
    </div>
  );
}
