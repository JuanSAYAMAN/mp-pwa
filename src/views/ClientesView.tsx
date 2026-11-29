import React, { useState, useMemo } from 'react';
import { Evento, EtapaEvento, EstadoEvento, TipoEvento } from '../types';
import {
  Search,
  Filter,
  Calendar,
  MapPin,
  ChevronRight,
  Phone,
  MessageSquare,
  X,
  SlidersHorizontal,
} from 'lucide-react';

interface ClientesViewProps {
  eventos: Evento[];
  onSelectEvento: (evento: Evento) => void;
}

export const ClientesView: React.FC<ClientesViewProps> = ({
  eventos,
  onSelectEvento,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEtapa, setSelectedEtapa] = useState<string>('todos');
  const [selectedEstado, setSelectedEstado] = useState<string>('todos');
  const [selectedTipo, setSelectedTipo] = useState<string>('todos');
  const [showFiltersModal, setShowFiltersModal] = useState(false);

  // Extract unique stages, states, types
  const allEtapas = useMemo(() => {
    return Array.from(new Set(eventos.map((e) => e.etapa).filter(Boolean)));
  }, [eventos]);

  const allEstados = useMemo(() => {
    return Array.from(new Set(eventos.map((e) => e.estado).filter(Boolean)));
  }, [eventos]);

  const allTipos = useMemo(() => {
    return Array.from(new Set(eventos.map((e) => e.tipoEvento).filter(Boolean)));
  }, [eventos]);

  // Filtered dataset
  const filteredEventos = useMemo(() => {
    return eventos.filter((e) => {
      // Search query matches client name, location, or package
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        e.cliente.toLowerCase().includes(q) ||
        (e.lugar && e.lugar.toLowerCase().includes(q)) ||
        (e.paquete && e.paquete.toLowerCase().includes(q)) ||
        (e.telefono && e.telefono.includes(q));

      const matchesEtapa = selectedEtapa === 'todos' || e.etapa === selectedEtapa;
      const matchesEstado = selectedEstado === 'todos' || e.estado === selectedEstado;
      const matchesTipo = selectedTipo === 'todos' || e.tipoEvento === selectedTipo;

      return matchesSearch && matchesEtapa && matchesEstado && matchesTipo;
    });
  }, [eventos, searchQuery, selectedEtapa, selectedEstado, selectedTipo]);

  const activeFiltersCount =
    (selectedEtapa !== 'todos' ? 1 : 0) +
    (selectedEstado !== 'todos' ? 1 : 0) +
    (selectedTipo !== 'todos' ? 1 : 0);

  const clearAllFilters = () => {
    setSelectedEtapa('todos');
    setSelectedEstado('todos');
    setSelectedTipo('todos');
    setSearchQuery('');
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200 text-left">
      {/* Title */}
      <div>
        <h1 className="text-xl font-black text-white">Clientes y Eventos</h1>
        <p className="text-xs text-zinc-400">
          Directorio y fichas de producción desde Agenda MP
        </p>
      </div>

      {/* Search Bar & Filter trigger */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por cliente, locación, teléfono..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-[#1C469B] focus:ring-1 focus:ring-[#1C469B] text-xs text-white placeholder-zinc-400 transition outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          onClick={() => setShowFiltersModal(true)}
          className={`flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
            activeFiltersCount > 0
              ? 'bg-[#1C469B]/20 border-[#1C469B] text-[#2D68E2]'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span className="hidden sm:inline">Filtros</span>
          {activeFiltersCount > 0 && (
            <span className="w-4 h-4 rounded-full bg-[#1C469B] text-white text-[10px] flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Quick Stage Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setSelectedEtapa('todos')}
          className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
            selectedEtapa === 'todos'
              ? 'bg-zinc-200 text-black font-semibold'
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          Todas las etapas
        </button>
        {allEtapas.map((etapa) => (
          <button
            key={etapa}
            onClick={() => setSelectedEtapa(etapa === selectedEtapa ? 'todos' : etapa)}
            className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition ${
              selectedEtapa === etapa
                ? 'bg-[#1C469B] text-white font-semibold'
                : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
            }`}
          >
            {etapa}
          </button>
        ))}
      </div>

      {/* Results Count & Clear Button */}
      <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
        <span>
          Mostrando <strong className="text-white">{filteredEventos.length}</strong> de {eventos.length} registros
        </span>
        {(searchQuery || activeFiltersCount > 0) && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-[#2D68E2] hover:underline font-semibold"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* List of Client / Event Cards */}
      {filteredEventos.length === 0 ? (
        <div className="p-10 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center space-y-2">
          <p className="text-sm font-semibold text-zinc-300">No se encontraron clientes</p>
          <p className="text-xs text-zinc-400">
            Intenta cambiar los términos de búsqueda o restablecer los filtros.
          </p>
          <button
            onClick={clearAllFilters}
            className="mt-2 px-4 py-2 rounded-xl bg-zinc-800 text-white text-xs font-semibold hover:bg-zinc-700"
          >
            Restablecer búsqueda
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEventos.map((evento) => (
            <div
              key={evento.id}
              onClick={() => onSelectEvento(evento)}
              className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800/90 hover:border-zinc-700 active:scale-[0.99] transition cursor-pointer space-y-2.5"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#1C469B]/20 text-[#2D68E2] border border-[#1C469B]/30 uppercase tracking-wider">
                    {evento.tipoEvento}
                  </span>
                  <span className="text-[10px] font-semibold text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                    {evento.etapa}
                  </span>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    evento.estado === 'Confirmado'
                      ? 'bg-emerald-500/15 text-[#63B21F]'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {evento.estado}
                </span>
              </div>

              {/* Client Name & Date */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-white truncate">{evento.cliente}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1C469B]" />
                    <span>{evento.fechaEvento || 'Fecha pendiente'}</span>
                    {evento.lugar && (
                      <>
                        <span className="text-zinc-600">•</span>
                        <MapPin className="w-3.5 h-3.5 text-[#E70006] shrink-0" />
                        <span className="truncate max-w-[140px]">{evento.lugar}</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-1">
                  <ChevronRight className="w-5 h-5 text-zinc-400" />
                </div>
              </div>

              {/* Package and Format summary */}
              {evento.paquete && (
                <div className="p-2 rounded-lg bg-zinc-950/60 border border-zinc-800/60 text-[11px] text-zinc-300 flex items-center justify-between">
                  <span className="truncate max-w-[240px] font-medium">{evento.paquete}</span>
                  {evento.formato && <span className="text-zinc-400 truncate max-w-[100px]">{evento.formato}</span>}
                </div>
              )}

              {/* Actions Footer */}
              <div className="pt-2 border-t border-zinc-800/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {evento.telefono && (
                    <>
                      <a
                        href={`tel:${evento.telefono}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition"
                        title="Llamar"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a
                        href={`https://wa.me/${evento.telefono.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 text-[#63B21F] border border-[#63B21F]/30 transition"
                        title="Enviar WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                </div>

                <button
                  onClick={() => onSelectEvento(evento)}
                  className="text-xs font-semibold text-[#2D68E2] hover:text-white transition flex items-center gap-1"
                >
                  <span>Ver ficha completa</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Advanced Filter Modal */}
      {showFiltersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-5 shadow-2xl relative text-left space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Filter className="w-4 h-4 text-[#1C469B]" />
                Filtrar Eventos
              </h3>
              <button
                onClick={() => setShowFiltersModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tipo de evento */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Tipo de Evento</label>
              <select
                value={selectedTipo}
                onChange={(e) => setSelectedTipo(e.target.value)}
                className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white outline-none focus:border-[#1C469B]"
              >
                <option value="todos">Todos los tipos</option>
                {allTipos.map((tipo) => (
                  <option key={tipo} value={tipo}>{tipo}</option>
                ))}
              </select>
            </div>

            {/* Etapa */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Etapa del Proyecto</label>
              <select
                value={selectedEtapa}
                onChange={(e) => setSelectedEtapa(e.target.value)}
                className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white outline-none focus:border-[#1C469B]"
              >
                <option value="todos">Todas las etapas</option>
                {allEtapas.map((etapa) => (
                  <option key={etapa} value={etapa}>{etapa}</option>
                ))}
              </select>
            </div>

            {/* Estado */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">Estado</label>
              <select
                value={selectedEstado}
                onChange={(e) => setSelectedEstado(e.target.value)}
                className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white outline-none focus:border-[#1C469B]"
              >
                <option value="todos">Todos los estados</option>
                {allEstados.map((estado) => (
                  <option key={estado} value={estado}>{estado}</option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={clearAllFilters}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold"
              >
                Limpiar
              </button>
              <button
                onClick={() => setShowFiltersModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#1C469B] text-white text-xs font-bold hover:bg-[#2D68E2]"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
