import React, { useState, useMemo } from 'react';
import { Evento } from '../types';
import {
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

interface PagosViewProps {
  eventos: Evento[];
  onSelectEvento: (evento: Evento) => void;
}

export const PagosView: React.FC<PagosViewProps> = ({
  eventos,
  onSelectEvento,
}) => {
  const [filterMode, setFilterMode] = useState<'todos' | 'con_saldo' | 'liquidados' | 'sin_registro'>('todos');

  // Strict calculations: only summing items that actually have valid numeric amounts!
  const stats = useMemo(() => {
    let totalContratado = 0;
    let totalPagado = 0;
    let totalSaldoPendiente = 0;

    let countConSaldo = 0;
    let countLiquidados = 0;
    let countSinRegistro = 0;

    eventos.forEach((e) => {
      const hasContratado = e.montoContratado !== null && !isNaN(e.montoContratado);
      const hasPagado = e.importePagado !== null && !isNaN(e.importePagado);
      const hasSaldo = e.saldoPendiente !== null && !isNaN(e.saldoPendiente);

      if (!hasContratado && !hasPagado && !hasSaldo) {
        countSinRegistro++;
        return;
      }

      if (hasContratado) totalContratado += e.montoContratado!;
      if (hasPagado) totalPagado += e.importePagado!;
      if (hasSaldo) {
        totalSaldoPendiente += e.saldoPendiente!;
        if (e.saldoPendiente! > 0) {
          countConSaldo++;
        } else {
          countLiquidados++;
        }
      } else if (hasContratado && hasPagado) {
        const diff = Math.max(0, e.montoContratado! - e.importePagado!);
        totalSaldoPendiente += diff;
        if (diff > 0) countConSaldo++;
        else countLiquidados++;
      }
    });

    return {
      totalContratado,
      totalPagado,
      totalSaldoPendiente,
      countConSaldo,
      countLiquidados,
      countSinRegistro,
    };
  }, [eventos]);

  // Filter list
  const filteredEventos = useMemo(() => {
    return eventos.filter((e) => {
      const isSinRegistro = e.montoContratado === null && e.importePagado === null && e.saldoPendiente === null;
      const isConSaldo = e.saldoPendiente !== null && e.saldoPendiente > 0;
      const isLiquidado = (e.saldoPendiente !== null && e.saldoPendiente === 0) || (e.montoContratado !== null && e.importePagado !== null && e.montoContratado <= e.importePagado);

      if (filterMode === 'con_saldo') return isConSaldo;
      if (filterMode === 'liquidados') return isLiquidado;
      if (filterMode === 'sin_registro') return isSinRegistro;
      return true;
    });
  }, [eventos, filterMode]);

  const formatCurrency = (val: number | null): { text: string; isAbsent: boolean; isZero: boolean } => {
    if (val === null || val === undefined) {
      return { text: 'Sin registrar', isAbsent: true, isZero: false };
    }
    if (val === 0) {
      return { text: '$0.00 MXN', isAbsent: false, isZero: true };
    }
    return {
      text: new Intl.NumberFormat('es-MX', {
        style: 'currency',
        currency: 'MXN',
        maximumFractionDigits: 0,
      }).format(val) + ' MXN',
      isAbsent: false,
      isZero: false,
    };
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200 text-left">
      {/* Title */}
      <div>
        <h1 className="text-xl font-black text-white">Control Financiero</h1>
        <p className="text-xs text-zinc-400">
          Montos contratados, anticipos y saldos reportados en Agenda MP
        </p>
      </div>

      {/* Global Financial Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Total Contratado */}
        <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Contratado</p>
          <p className="text-xl font-black text-white mt-1">
            {formatCurrency(stats.totalContratado).text}
          </p>
          <p className="text-[10px] text-zinc-400 mt-0.5">Sumatoria de eventos con monto</p>
        </div>

        {/* Total Pagado */}
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-900/50">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#63B21F]">Cobrado / Anticipos</p>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#63B21F]" />
          </div>
          <p className="text-xl font-black text-[#63B21F] mt-1">
            {formatCurrency(stats.totalPagado).text}
          </p>
          <p className="text-[10px] text-zinc-400 mt-0.5">Ingresos confirmados</p>
        </div>

        {/* Saldo Pendiente */}
        <div className="p-4 rounded-2xl bg-red-950/30 border border-red-900/50">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#E70006]">Por Cobrar</p>
            <Clock className="w-3.5 h-3.5 text-[#E70006]" />
          </div>
          <p className="text-xl font-black text-[#E70006] mt-1">
            {formatCurrency(stats.totalSaldoPendiente).text}
          </p>
          <p className="text-[10px] text-zinc-400 mt-0.5">{stats.countConSaldo} contratos con saldo</p>
        </div>
      </div>

      {/* Strict Accounting Rule Notice */}
      <div className="p-3 rounded-xl bg-zinc-950/80 border border-zinc-800 flex items-start gap-2 text-xs text-zinc-400">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed text-[11px]">
          <strong>Regla de integridad:</strong> La app distingue estrictamente importes de <span className="text-emerald-400">$0.00 MXN</span> (cuando el cliente liquidó o no adeuda) frente a valores <span className="text-zinc-300 italic">"Sin registrar"</span> (celdas vacías en Google Sheets). Ningún valor ausente se convierte falsamente en cero.
        </p>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setFilterMode('todos')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
            filterMode === 'todos'
              ? 'bg-zinc-200 text-black'
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          Todos ({eventos.length})
        </button>

        <button
          onClick={() => setFilterMode('con_saldo')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
            filterMode === 'con_saldo'
              ? 'bg-[#E70006] text-white'
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#E70006]" />
          <span>Con Saldo ({stats.countConSaldo})</span>
        </button>

        <button
          onClick={() => setFilterMode('liquidados')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
            filterMode === 'liquidados'
              ? 'bg-[#63B21F] text-black font-bold'
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-[#63B21F]" />
          <span>Liquidados ({stats.countLiquidados})</span>
        </button>

        <button
          onClick={() => setFilterMode('sin_registro')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition ${
            filterMode === 'sin_registro'
              ? 'bg-zinc-700 text-white'
              : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5 text-zinc-400" />
          <span>Sin registrar ({stats.countSinRegistro})</span>
        </button>
      </div>

      {/* Financial list of events */}
      {filteredEventos.length === 0 ? (
        <div className="p-8 rounded-2xl bg-zinc-900/40 border border-zinc-800 text-center space-y-2">
          <DollarSign className="w-8 h-8 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">No hay eventos para este filtro</p>
          <p className="text-xs text-zinc-400">Verifica la información registrada en Agenda MP.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEventos.map((evento) => {
            const contratado = formatCurrency(evento.montoContratado);
            const pagado = formatCurrency(evento.importePagado);
            const saldo = formatCurrency(evento.saldoPendiente);

            return (
              <div
                key={evento.id}
                onClick={() => onSelectEvento(evento)}
                className="p-4 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 active:scale-[0.99] transition cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                        {evento.tipoEvento}
                      </span>
                      <span className="text-[10px] text-zinc-400">{evento.fechaEvento}</span>
                    </div>
                    <h3 className="text-base font-bold text-white">{evento.cliente}</h3>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                      saldo.isAbsent
                        ? 'bg-zinc-800 text-zinc-400'
                        : saldo.isZero
                        ? 'bg-emerald-500/15 text-[#63B21F] border border-emerald-500/30'
                        : 'bg-red-500/15 text-[#E70006] border border-red-500/30'
                    }`}
                  >
                    {saldo.isAbsent
                      ? 'Sin registrar'
                      : saldo.isZero
                      ? 'Liquidado'
                      : 'Adeudo'}
                  </span>
                </div>

                {/* Financial 3-column pill */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-zinc-950 border border-zinc-800/80 text-xs">
                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Contratado</span>
                    <p className={`font-bold mt-0.5 ${contratado.isAbsent ? 'text-zinc-400 italic text-[11px]' : 'text-white'}`}>
                      {contratado.text}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Pagado</span>
                    <p className={`font-bold mt-0.5 ${pagado.isAbsent ? 'text-zinc-400 italic text-[11px]' : 'text-[#63B21F]'}`}>
                      {pagado.text}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase font-semibold">Saldo</span>
                    <p className={`font-bold mt-0.5 ${saldo.isAbsent ? 'text-zinc-400 italic text-[11px]' : (saldo.isZero ? 'text-emerald-400' : 'text-[#E70006]')}`}>
                      {saldo.text}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                  <span>{evento.paquete || 'Paquete no detallado'}</span>
                  <span className="text-[#2D68E2] font-semibold flex items-center gap-0.5">
                    Detalles
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
