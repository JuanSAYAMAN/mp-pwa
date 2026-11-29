import React, { useState, useEffect } from 'react';
import { Evento, Cita, Nota, AppUser, DriveItem, DriveFolderResponse } from '../types';
import { AgendaMpService, extractDriveFolderId } from '../services/agendaMpService';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Video,
  FileText,
  DollarSign,
  AlertCircle,
  ExternalLink,
  FolderOpen,
  Folder,
  File,
  MessageSquare,
  Lock,
  Loader2,
  RefreshCw,
} from 'lucide-react';

interface EventDetailModalProps {
  evento: Evento | null;
  onClose: () => void;
  citas: Cita[];
  notas: Nota[];
  currentUser: AppUser;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  evento,
  onClose,
  citas,
  notas,
  currentUser,
}) => {
  // Google Drive Folder integration
  const folderId = evento?.driveFolderUrl ? extractDriveFolderId(evento.driveFolderUrl) : null;
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveFolder, setDriveFolder] = useState<DriveFolderResponse | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  useEffect(() => {
    if (!evento || !folderId) {
      setDriveFolder(null);
      setDriveError(null);
      setDriveLoading(false);
      return;
    }

    let isMounted = true;
    setDriveLoading(true);
    setDriveError(null);

    AgendaMpService.fetchDriveFolder(folderId)
      .then((res) => {
        if (!isMounted) return;
        if (res.ok && res.data) {
          setDriveFolder(res.data);
          setDriveError(null);
        } else {
          setDriveFolder(null);
          setDriveError(res.error || 'No fue posible consultar la carpeta en Google Drive.');
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setDriveFolder(null);
        setDriveError(err.message || 'Error de conexión al consultar Google Drive.');
      })
      .finally(() => {
        if (isMounted) setDriveLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [evento?.id, folderId]);

  if (!evento) return null;

  const handleRefreshDrive = () => {
    if (!folderId) return;
    setDriveLoading(true);
    setDriveError(null);
    AgendaMpService.fetchDriveFolder(folderId)
      .then((res) => {
        if (res.ok && res.data) {
          setDriveFolder(res.data);
          setDriveError(null);
        } else {
          setDriveFolder(null);
          setDriveError(res.error || 'No fue posible consultar la carpeta en Google Drive.');
        }
      })
      .catch((err) => {
        setDriveFolder(null);
        setDriveError(err.message || 'Error de conexión al consultar Google Drive.');
      })
      .finally(() => {
        setDriveLoading(false);
      });
  };

  // Format currency helper with strict absent vs zero handling
  const formatMoney = (amount: number | null): { text: string; isAbsent: boolean; isZero: boolean } => {
    if (amount === null || amount === undefined) {
      return { text: 'Sin registrar en Agenda MP', isAbsent: true, isZero: false };
    }
    if (amount === 0) {
      return { text: '$0.00 MXN', isAbsent: false, isZero: true };
    }
    return {
      text: new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        maximumFractionDigits: 0,
      }).format(amount) + ' MXN',
      isAbsent: false,
      isZero: false,
    };
  };

  const contratado = formatMoney(evento.montoContratado);
  const pagado = formatMoney(evento.importePagado);
  const saldo = formatMoney(evento.saldoPendiente);

  // Filter notes and appointments for this client
  const clientCitas = citas.filter((c) =>
    c.clienteNombre.toLowerCase().includes(evento.cliente.toLowerCase())
  );
  const clientNotas = notas.filter((n) =>
    n.clienteNombre.toLowerCase().includes(evento.cliente.toLowerCase())
  );

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return 'Fecha no especificada';
    try {
      const [y, m, d] = dateStr.split('-');
      if (y && m && d) {
        const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        return date.toLocaleDateString('es-MX', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden text-left">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 flex items-start justify-between gap-3 bg-zinc-950/70">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1C469B]/20 text-[#2D68E2] border border-[#1C469B]/30 uppercase tracking-wider">
                {evento.tipoEvento}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  evento.estado === 'Confirmado'
                    ? 'bg-emerald-500/20 text-[#63B21F] border border-emerald-500/30'
                    : evento.estado === 'Cancelado'
                    ? 'bg-red-500/20 text-[#E70006] border border-red-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                {evento.estado}
              </span>
              <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                Etapa: {evento.etapa}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white truncate">{evento.cliente}</h2>
            <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5 text-[#1C469B]" />
              <span className="capitalize">{formatDisplayDate(evento.fechaEvento)}</span>
              {evento.hora && (
                <>
                  <span className="text-zinc-600">•</span>
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{evento.hora} hrs</span>
                </>
              )}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* Quick Contact Bar */}
          {(evento.telefono || evento.email) && (
            <div className="flex flex-wrap gap-2">
              {evento.telefono && (
                <>
                  <a
                    href={`tel:${evento.telefono}`}
                    className="flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 font-semibold transition"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#63B21F]" />
                    <span>Llamar</span>
                  </a>
                  <a
                    href={`https://wa.me/${evento.telefono.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 text-[#63B21F] border border-[#63B21F]/30 font-semibold transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </>
              )}
              {evento.email && (
                <a
                  href={`mailto:${evento.email}`}
                  className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 transition"
                  title={evento.email}
                >
                  <Mail className="w-3.5 h-3.5 text-[#1C469B]" />
                  <span className="truncate max-w-[150px]">{evento.email}</span>
                </a>
              )}
            </div>
          )}

          {/* Location Card */}
          {evento.lugar && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-zinc-950/60 border border-zinc-800/80">
              <MapPin className="w-4 h-4 text-[#E70006] shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Locación / Recinto</p>
                <p className="text-zinc-200 font-medium">{evento.lugar}</p>
              </div>
            </div>
          )}

          {/* Package and Format (Audiovisual Specifications) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-400">
                <Video className="w-3.5 h-3.5 text-[#1C469B]" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Paquete Contratado</span>
              </div>
              <p className="text-white font-semibold text-xs">{evento.paquete || 'No especificado en Agenda MP'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-400">
                <FileText className="w-3.5 h-3.5 text-[#63B21F]" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Formato / Entregables</span>
              </div>
              <p className="text-white font-semibold text-xs">{evento.formato || 'Formato estándar de entrega'}</p>
            </div>
          </div>

          {/* Financial Breakdown (Strict adherence to absent vs 0 rule) */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5 text-[#63B21F]" />
                Estado Financiero (Agenda MP)
              </span>
              <span className="text-[10px] text-zinc-400">Solo lectura</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800/70">
                <p className="text-[10px] text-zinc-400 font-medium">Contratado</p>
                <p className={`text-xs font-bold mt-0.5 ${contratado.isAbsent ? 'text-zinc-400 italic' : 'text-white'}`}>
                  {contratado.text}
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800/70">
                <p className="text-[10px] text-zinc-400 font-medium">Pagado</p>
                <p className={`text-xs font-bold mt-0.5 ${pagado.isAbsent ? 'text-zinc-400 italic' : 'text-[#63B21F]'}`}>
                  {pagado.text}
                </p>
              </div>

              <div className="p-2.5 rounded-lg bg-zinc-900 border border-zinc-800/70">
                <p className="text-[10px] text-zinc-400 font-medium">Saldo</p>
                <p className={`text-xs font-bold mt-0.5 ${saldo.isAbsent ? 'text-zinc-400 italic' : (saldo.isZero ? 'text-emerald-400' : 'text-[#E70006]')}`}>
                  {saldo.text}
                </p>
              </div>
            </div>

            {(contratado.isAbsent || pagado.isAbsent || saldo.isAbsent) && (
              <p className="text-[10px] text-amber-400/90 flex items-center gap-1.5">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>Algunos montos no están registrados en la hoja de cálculo. Se muestran como ausentes sin alterar el cálculo.</span>
              </p>
            )}
          </div>

          {/* Observations & Notes */}
          {evento.notasTexto && (
            <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-1.5">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Notas de producción</p>
              <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{evento.notasTexto}</p>
            </div>
          )}

          {/* Associated Appointments (Citas) */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Citas y reuniones registradas ({clientCitas.length})</p>
            {clientCitas.length === 0 ? (
              <p className="text-zinc-400 text-xs italic p-3 bg-zinc-950/40 rounded-xl border border-zinc-800/50">
                No hay citas programadas para este cliente en la pestaña Notas.
              </p>
            ) : (
              <div className="space-y-1.5">
                {clientCitas.map((cita) => (
                  <div key={cita.id} className="p-2.5 rounded-lg bg-zinc-950/80 border border-zinc-800 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-white">{cita.motivo}</p>
                      <p className="text-[11px] text-zinc-400">
                        {cita.fecha} a las {cita.hora} hrs • {cita.lugar || 'Estudio'}
                      </p>
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${cita.realizada ? 'bg-zinc-800 text-zinc-400' : 'bg-blue-950 text-[#2D68E2]'}`}>
                      {cita.realizada ? 'Realizada' : 'Pendiente'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Google Drive & Contracts (Real-Time Read-Only Integration) */}
          <div className="p-3.5 rounded-xl bg-zinc-950/60 border border-zinc-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-[#1C469B]" />
                Documentos y Archivos de Producción
              </span>
              <div className="flex items-center gap-2">
                {folderId && (
                  <button
                    onClick={handleRefreshDrive}
                    disabled={driveLoading}
                    title="Actualizar archivos de Drive"
                    className="p-1 rounded text-zinc-400 hover:text-white hover:bg-zinc-800 transition disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${driveLoading ? 'animate-spin text-blue-400' : ''}`} />
                  </button>
                )}
                <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-zinc-400" />
                  Solo autorizados
                </span>
              </div>
            </div>

            {/* Quick Actions (Main Folder & Contract) */}
            <div className="flex flex-wrap gap-2">
              {evento.driveFolderUrl && (
                <a
                  href={evento.driveFolderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-white hover:bg-zinc-800 transition text-[11px]"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-blue-400" />
                  <span>Abrir Carpeta en Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}

              {evento.contratoUrl && (
                <a
                  href={evento.contratoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-white hover:bg-zinc-800 transition text-[11px]"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ver Contrato Firmado</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Google Drive Folder Contents & States */}
            {!evento.driveFolderUrl ? (
              <div className="text-[11px] text-zinc-400 italic p-2.5 bg-zinc-900/40 rounded-lg border border-zinc-800/40">
                No hay carpeta de Google Drive enlazada para este evento en Agenda MP.
              </div>
            ) : !folderId ? (
              <div className="text-[11px] text-amber-400/90 p-2.5 bg-amber-950/20 rounded-lg border border-amber-900/40 flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>El enlace en Agenda MP no contiene un identificador válido de Google Drive.</span>
              </div>
            ) : driveLoading && !driveFolder ? (
              <div className="flex items-center justify-center gap-2 p-4 rounded-lg bg-zinc-900/40 border border-zinc-800/40 text-zinc-400 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#1C469B]" />
                <span>Consultando archivos y carpetas en Google Drive...</span>
              </div>
            ) : driveError ? (
              <div className="p-3 rounded-lg bg-red-950/20 border border-red-900/30 text-xs space-y-2">
                <div className="flex items-start gap-2 text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold text-red-300">No se pudo cargar el contenido de Drive</p>
                    <p className="text-[11px] text-red-300/80 mt-0.5">{driveError}</p>
                  </div>
                </div>
                <div className="text-right">
                  <button
                    onClick={handleRefreshDrive}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] font-medium transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Reintentar</span>
                  </button>
                </div>
              </div>
            ) : driveFolder ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 px-0.5">
                  <span className="font-medium text-zinc-300 truncate max-w-[260px]">
                    {driveFolder.folderName || 'Carpeta de Drive'}
                  </span>
                  <span className="shrink-0 text-zinc-400">
                    {driveFolder.items.length === 0
                      ? '0 elementos'
                      : `${driveFolder.items.length} ${driveFolder.items.length === 1 ? 'elemento' : 'elementos'}`}
                  </span>
                </div>

                {driveFolder.items.length === 0 ? (
                  <div className="text-[11px] text-zinc-400 italic p-3 bg-zinc-900/40 rounded-lg border border-zinc-800/40 text-center">
                    Esta carpeta de Google Drive no contiene archivos ni subcarpetas por el momento.
                  </div>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                    {driveFolder.items.map((item: DriveItem) => (
                      <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group flex items-center justify-between gap-2 p-2 rounded-lg bg-zinc-900/80 hover:bg-zinc-800/90 border border-zinc-800 hover:border-zinc-700 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.isFolder ? (
                            <Folder className="w-4 h-4 text-blue-400 shrink-0" />
                          ) : (
                            <File className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs text-zinc-200 group-hover:text-white font-medium truncate">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                              <span>{item.isFolder ? 'Carpeta' : (item.sizeFormatted || 'Archivo')}</span>
                              {item.lastModified && (
                                <>
                                  <span>•</span>
                                  <span>{new Date(item.lastModified).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-blue-400 shrink-0 transition" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 border-t border-zinc-800 bg-zinc-950 text-right">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition"
          >
            Cerrar Ficha
          </button>
        </div>
      </div>
    </div>
  );
};
