import React, { useState } from 'react';
import { Evento, Cita } from '../types';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ChevronRight,
  Filter,
  CheckCircle,
  Video,
  Users,
} from 'lucide-react';

interface AgendaViewProps {
  eventos: Evento[];
  citas: Cita[];
  onSelectEvento: (evento: Evento) => void;
}

type TimelineItem =
  | { type: 'evento'; date: string; data: Evento }
  | { type: 'cita'; date: string; data: Cita };

export const AgendaView: React.FC<AgendaViewProps> = ({
  eventos,
  citas,
  onSelectEvento,
}) => {
  const [filterType, setFilterType] = useState<'todos' | 'eventos' | 'citas'>('todos');
  const todayStr = new Date().toISOString().substring(0, 10);

  // Helper to determine if an event or appointment is concluded
  const isItemConcluded = (item: TimelineItem): boolean => {
    if (item.date < todayStr) return true;
    if (item.type === 'evento') {
      if ((item.data.etapa === 'Entregado' || item.data.etapa === 'Cerrado') && item.date <= todayStr) {
        return true;
      }
    }
    if (item.type === 'cita') {
      if (item.data.realizada && item.date <= todayStr) {
        return true;
      }
    }
    return false;
  };

  // Group items into upcoming/pending vs concluded
  const proximosYPendientes: TimelineItem[] = [];
  const concluidos: TimelineItem[] = [];

  eventos.forEach((e) => {
    if (e.fechaEvento && e.fechaEvento.trim() !== '') {
      const item: TimelineItem = { type: 'evento', date: e.fechaEvento, data: e };
      if (isItemConcluded(item)) {
        concluidos.push(item);
      } else {
        proximosYPendientes.push(item);
      }
    }
  });

  citas.forEach((c) => {
    if (c.fecha && c.fecha.trim() !== '') {
      const item: TimelineItem = { type: 'cita', date: c.fecha, data: c };
      if (isItemConcluded(item)) {
        concluidos.push(item);
      } else {
        proximosYPendientes.push(item);
      }
    }
  });

  // 1. Próximos y pendientes: ordenados del más cercano al más lejano (ascendente)
  proximosYPendientes.sort((a, b) => {
    const dateComp = a.date.localeCompare(b.date);
    if (dateComp !== 0) return dateComp;
    return (a.data.hora || '').localeCompare(b.data.hora || '');
  });

  // 2. Concluidos: ordenados del más reciente al más antiguo (descendente)
  concluidos.sort((a, b) => {
    const dateComp = b.date.localeCompare(a.date);
    if (dateComp !== 0) return dateComp;
    return (b.data.hora || '').localeCompare(a.data.hora || '');
  });

  // Combinar: primero próximos y pendientes, al final los concluidos
  const timelineItems: TimelineItem[] = [...proximosYPendientes, ...concluidos];

  // Filter items
  const filteredItems = timelineItems.filter((item) => {
    if (filterType === 'eventos') return item.type === 'evento';
    if (filterType === 'citas') return item.type === 'cita';
    return true;
  });
  const getRelativeBadge = (dateStr: string) => {
    if (dateStr === todayStr) {
      return { text: 'HOY', color: 'bg-[#E70006] text-white font-black' };
    }
    const today = new Date(todayStr);
    const target = new Date(dateStr);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return { text: 'MAÑANA', color: 'bg-amber-500 text-black font-bold' };
    }
    if (diffDays > 1 && diffDays <= 7) {
      return { text: `En ${diffDays} días`, color: 'bg-[#1C469B] text-white font-semibold' };
    }
    if (diffDays < 0) {
      return { text: 'Concluido', color: 'bg-zinc-800 text-zinc-400' };
    }
    return null;
  };

  const formatFriendlyDate = (dateStr: string) => {
    try {
      const [y, m, d] = dateStr.split('-');
      if (y && m && d) {
        const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        return date.toLocaleDateString('es-MX', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200">
      {/* Header and Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
        <div>
          <h1 className="text-xl font-black text-white">Agenda Cronológica</h1>
          <p className="text-xs text-zinc-400">
            {filteredItems.length} actividades programadas en Agenda MP
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 self-start sm:self-auto">
          <button
            onClick={() => setFilterType('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'todos'
                ? 'bg-zinc-800 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Todos ({timelineItems.length})
          </button>
          <button
            onClick={() => setFilterType('eventos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              filterType === 'eventos'
                ? 'bg-[#1C469B] text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Video className="w-3 h-3" />
            <span>Eventos ({timelineItems.filter((i) => i.type === 'evento').length})</span>
          </button>
          <button
            onClick={() => setFilterType('citas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
              filterType === 'citas'
                ? 'bg-[#63B21F] text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>Citas ({timelineItems.filter((i) => i.type === 'cita').length})</span>
          </button>
        </div>
      </div>

      {/* Timeline items */}
      {filteredItems.length === 0 ? (
        <div className="p-10 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center space-y-2">
          <CalendarIcon className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">No hay elementos en esta vista</p>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            No se encontraron eventos ni citas para el filtro seleccionado. Verifica que la columna Fecha contenga datos en tu hoja de cálculo.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item, idx) => {
            const relBadge = getRelativeBadge(item.date);

            if (item.type === 'evento') {
              const evento = item.data;
              return (
                <div
                  key={`evento-${evento.id}-${idx}`}
                  onClick={() => onSelectEvento(evento)}
                  className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 active:scale-[0.99] transition cursor-pointer text-left space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#1C469B]" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#2D68E2]">
                        Evento Audiovisual • {evento.tipoEvento}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {relBadge && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-md ${relBadge.color}`}>
                          {relBadge.text}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-md">
                        {evento.etapa}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">{evento.cliente}</h3>
                      <p className="text-xs text-zinc-400 font-medium capitalize mt-0.5 flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5 text-[#1C469B]" />
                        <span>{formatFriendlyDate(evento.fechaEvento)}</span>
                        {evento.hora && <span>• {evento.hora} hrs</span>}
                      </p>
                    </div>

                    <ChevronRight className="w-5 h-5 text-zinc-400 shrink-0 mt-1" />
                  </div>

                  {evento.lugar && (
                    <p className="text-xs text-zinc-300 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#E70006] shrink-0" />
                      <span className="truncate">{evento.lugar}</span>
                    </p>
                  )}

                  {evento.paquete && (
                    <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="truncate">Paquete: {evento.paquete}</span>
                      <span className="text-zinc-400 font-medium shrink-0">Toca para ver ficha</span>
                    </div>
                  )}
                </div>
              );
            } else {
              // Cita
              const cita = item.data;
              return (
                <div
                  key={`cita-${cita.id}-${idx}`}
                  className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 text-left space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#63B21F]" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#63B21F]">
                        Cita / Reunión
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {relBadge && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-md ${relBadge.color}`}>
                          {relBadge.text}
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                          cita.realizada
                            ? 'bg-zinc-800 text-zinc-400'
                            : 'bg-emerald-500/15 text-[#63B21F] border border-emerald-500/30'
                        }`}
                      >
                        {cita.realizada ? 'Completada' : 'Pendiente'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">{cita.motivo}</h3>
                    <p className="text-xs text-zinc-300 mt-0.5">
                      Cliente: <span className="font-semibold text-white">{cita.clienteNombre}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 pt-1">
                    <span className="flex items-center gap-1 text-zinc-300">
                      <CalendarIcon className="w-3.5 h-3.5 text-[#63B21F]" />
                      <span>{formatFriendlyDate(cita.fecha)}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{cita.hora} hrs</span>
                    </span>
                    {cita.lugar && (
                      <span className="flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                        <span className="truncate">{cita.lugar}</span>
                      </span>
                    )}
                  </div>

                  {cita.notas && (
                    <p className="text-[11px] text-zinc-400 italic pt-1 border-t border-zinc-800/60">
                      "{cita.notas}"
                    </p>
                  )}
                </div>
              );
            }
          })}
        </div>
      )}
    </div>
  );
};
