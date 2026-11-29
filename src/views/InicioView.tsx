import React from 'react';
import { Evento, Cita, AppUser, ConnectionState } from '../types';
import {
  Calendar,
  Clock,
  Users,
  DollarSign,
  AlertCircle,
  ChevronRight,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { TabType } from '../components/BottomNavigation';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface InicioViewProps {
  eventos: Evento[];
  citas: Cita[];
  currentUser: AppUser;
  connectionStatus: ConnectionState;
  isDemoMode: boolean;
  onNavigate: (tab: TabType) => void;
  onSelectEvento: (evento: Evento) => void;
  onOpenConexion: () => void;
}

export const InicioView: React.FC<InicioViewProps> = ({
  eventos,
  citas,
  currentUser,
  connectionStatus,
  isDemoMode,
  onNavigate,
  onSelectEvento,
  onOpenConexion,
}) => {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const proximosEventos = [...eventos]
    .filter((e) => e.fechaEvento >= todayStr)
    .sort((a, b) => a.fechaEvento.localeCompare(b.fechaEvento))
    .slice(0, 3);

  // Pending upcoming appointments
  const proximasCitas = [...citas]
    .filter((c) => !c.realizada && c.fecha >= todayStr)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora))
    .slice(0, 3);

  // Financial summary (only calculating valid non-null entries)
  const eventosConSaldo = eventos.filter(
    (e) => e.saldoPendiente !== null && e.saldoPendiente > 0
  );
  const totalSaldoPendiente = eventosConSaldo.reduce(
    (sum, e) => sum + (e.saldoPendiente || 0),
    0
  );

  return (
    <div className="space-y-5 pb-20 animate-in fade-in duration-200">
      {/* Welcome Card & Studio Identity */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-black border border-zinc-800 p-5 shadow-xl">
        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#E70006] animate-pulse" />
              <p className="text-[11px] font-bold tracking-widest uppercase text-zinc-400">
                MEGAPIXEL AUDIOVISUAL
              </p>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              Hola, {currentUser.name}
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Panel privado de consulta • {currentUser.role}
            </p>
          </div>

          <PWAInstallButton />
        </div>
      </div>

      {/* Connection State Alert Banner */}
      {connectionStatus === 'pending' && !isDemoMode && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 text-left">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Agenda MP pendiente de configuración
              </h3>
              <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                Los datos reales aún no están vinculados. Para proteger tu información, no mostramos datos falsos como si fueran reales. Conecta de forma segura tu Google Apps Script de solo lectura en la pestaña Conexión.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={onOpenConexion}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 transition"
                >
                  Configurar conexión ahora
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {connectionStatus === 'disconnected' && !isDemoMode && (
        <div className="rounded-2xl bg-red-500/10 border border-red-500/30 p-4 text-left">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#E70006] shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-xs font-bold text-red-400 uppercase tracking-wider">
                Desconectada de Agenda MP
              </h3>
              <p className="text-xs text-zinc-300 mt-1">
                No fue posible verificar la conexión con Google Apps Script. Revisa tu token o URL de servicio.
              </p>
              <button
                onClick={onOpenConexion}
                className="mt-2 text-xs font-bold text-red-400 underline hover:text-white"
              >
                Revisar parámetros de enlace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          onClick={() => onNavigate('agenda')}
          className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-left transition active:scale-95 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Próximos</span>
            <Calendar className="w-4 h-4 text-[#1C469B] group-hover:scale-110 transition" />
          </div>
          <p className="text-xl font-black text-white mt-1.5">{eventos.length}</p>
          <p className="text-[10px] text-zinc-400">Eventos en sistema</p>
        </button>

        <button
          onClick={() => onNavigate('agenda')}
          className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-left transition active:scale-95 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Citas</span>
            <Clock className="w-4 h-4 text-[#63B21F] group-hover:scale-110 transition" />
          </div>
          <p className="text-xl font-black text-white mt-1.5">{proximasCitas.length}</p>
          <p className="text-[10px] text-zinc-400">Reuniones pendientes</p>
        </button>

        <button
          onClick={() => onNavigate('clientes')}
          className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-left transition active:scale-95 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Clientes</span>
            <Users className="w-4 h-4 text-blue-400 group-hover:scale-110 transition" />
          </div>
          <p className="text-xl font-black text-white mt-1.5">
            {new Set(eventos.map((e) => e.cliente)).size}
          </p>
          <p className="text-[10px] text-zinc-400">Clientes únicos</p>
        </button>

        <button
          onClick={() => onNavigate('pagos')}
          className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 text-left transition active:scale-95 group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Por cobrar</span>
            <DollarSign className="w-4 h-4 text-[#E70006] group-hover:scale-110 transition" />
          </div>
          <p className="text-lg font-black text-[#E70006] mt-1.5 truncate">
            {totalSaldoPendiente > 0
              ? `$${(totalSaldoPendiente / 1000).toFixed(1)}k`
              : '$0'}
          </p>
          <p className="text-[10px] text-zinc-400">{eventosConSaldo.length} con saldo</p>
        </button>
      </div>

      {/* Quick Nav Shortcut Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => onNavigate('clientes')}
          className="flex-1 min-w-[120px] p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <Users className="w-3.5 h-3.5 text-[#1C469B]" />
          <span>Ver Clientes</span>
        </button>
        <button
          onClick={() => onNavigate('agenda')}
          className="flex-1 min-w-[120px] p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <Calendar className="w-3.5 h-3.5 text-[#63B21F]" />
          <span>Calendario</span>
        </button>
        <button
          onClick={() => onNavigate('pagos')}
          className="flex-1 min-w-[120px] p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
        >
          <DollarSign className="w-3.5 h-3.5 text-amber-400" />
          <span>Estado Pagos</span>
        </button>
      </div>

      {/* Upcoming Events Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <span className="w-1.5 h-3.5 rounded bg-[#1C469B]" />
            Próximos Eventos Audiovisuales
          </h2>
          <button
            onClick={() => onNavigate('agenda')}
            className="text-xs text-[#2D68E2] hover:text-white flex items-center gap-0.5 font-medium transition"
          >
            Ver todos
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {eventos.length === 0 ? (
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-8 text-center space-y-2">
            <Calendar className="w-8 h-8 text-zinc-400 mx-auto" />
            <p className="text-xs font-semibold text-zinc-300">
              {connectionStatus === 'connected'
                ? 'No hay eventos registrados en la pestaña Datos de Agenda MP.'
                : 'Conexión con Agenda MP pendiente.'}
            </p>
            <p className="text-[11px] text-zinc-400 max-w-xs mx-auto">
              {connectionStatus === 'connected'
                ? 'Los eventos agregados a tu hoja de cálculo aparecerán aquí automáticamente.'
                : 'Vincula tu Google Apps Script de solo lectura para sincronizar los eventos de tu estudio.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {proximosEventos.map((evento) => (
              <div
                key={evento.id}
                onClick={() => onSelectEvento(evento)}
                className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800/90 hover:border-zinc-700 active:scale-[0.99] transition cursor-pointer flex items-center justify-between gap-3 text-left"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {evento.fechaEvento === todayStr && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-[#E70006] text-white tracking-wider">
                        HOY
                      </span>
                    )}
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#1C469B]/20 text-[#2D68E2] border border-[#1C469B]/30 uppercase tracking-wider">
                      {evento.tipoEvento}
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded">
                      {evento.etapa}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white truncate">{evento.cliente}</h3>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-1">
                    <span className="flex items-center gap-1 font-medium text-zinc-300">
                      <Calendar className="w-3 h-3 text-[#1C469B]" />
                      {evento.fechaEvento}
                    </span>
                    {evento.lugar && (
                      <span className="flex items-center gap-1 truncate text-zinc-400">
                        <MapPin className="w-3 h-3 text-[#E70006] shrink-0" />
                        <span className="truncate">{evento.lugar}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                      evento.estado === 'Confirmado'
                        ? 'bg-emerald-500/15 text-[#63B21F]'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {evento.estado}
                  </span>
                  <div className="mt-2 text-zinc-400 hover:text-white">
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming Appointments (Citas) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <span className="w-1.5 h-3.5 rounded bg-[#63B21F]" />
            Citas y Reuniones Próximas
          </h2>
          <button
            onClick={() => onNavigate('agenda')}
            className="text-xs text-[#63B21F] hover:text-white flex items-center gap-0.5 font-medium transition"
          >
            Ver agenda
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {proximasCitas.length === 0 ? (
          <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 text-center">
            <p className="text-xs text-zinc-400">No hay citas pendientes próximas registradas.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {proximasCitas.map((cita) => (
              <div
                key={cita.id}
                className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{cita.motivo}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Cliente: <span className="text-zinc-200">{cita.clienteNombre}</span>
                  </p>
                  <p className="text-[10px] text-zinc-400 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#63B21F]" />
                    <span>{cita.fecha} a las {cita.hora} hrs • {cita.lugar || 'Estudio'}</span>
                  </p>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-950 text-[#2D68E2] border border-blue-800/40 font-semibold shrink-0">
                  Pendiente
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
