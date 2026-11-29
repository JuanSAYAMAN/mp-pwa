import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, X, CheckCircle, Share } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // If already installed in standalone mode on Android phone, hide the button
  if (isInstalled) {
    return null;
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {isInstallable && (
          <button
            onClick={install}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#1C469B] to-[#2D68E2] text-white text-xs font-semibold shadow-md hover:brightness-110 active:scale-95 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instalar en Android</span>
          </button>
        )}

        {/* If ambient badge or user wants manual instructions */}
        <button
          onClick={() => setShowGuide(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-700/80 text-zinc-300 text-xs font-medium hover:bg-zinc-800 transition"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#63B21F]" />
          <span>Cómo instalar</span>
        </button>
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl relative text-left">
            <button
              onClick={() => setShowGuide(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-[#2D68E2]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Instalar MEGAPIXEL</h3>
                <p className="text-xs text-zinc-400">En tu teléfono Android o iOS</p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-zinc-300">
              <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3.5 space-y-2">
                <p className="font-semibold text-white flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#63B21F] text-black font-black text-[10px] flex items-center justify-center">1</span>
                  En Android (Google Chrome):
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-zinc-400 pl-1">
                  <li>Toca el menú de los <strong>tres puntos (⋮)</strong> en la esquina superior derecha del navegador.</li>
                  <li>Selecciona <strong>"Instalar aplicación"</strong> o <strong>"Agregar a la pantalla principal"</strong>.</li>
                  <li>Confirma la instalación. Aparecerá el ícono de MEGAPIXEL junto a tus demás aplicaciones nativas.</li>
                </ol>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800 rounded-xl p-3.5 space-y-2">
                <p className="font-semibold text-white flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#1C469B] text-white font-black text-[10px] flex items-center justify-center">2</span>
                  En iPhone / iPad (Safari):
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-zinc-400 pl-1">
                  <li>Toca el botón <strong>Compartir</strong> (<Share className="w-3 h-3 inline" />).</li>
                  <li>Desplázate hacia abajo y presiona <strong>"Agregar al inicio"</strong>.</li>
                </ol>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#63B21F] bg-[#63B21F]/10 border border-[#63B21F]/20 p-2.5 rounded-lg">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>Funciona a pantalla completa, sin barra de direcciones, como app nativa.</span>
              </div>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
