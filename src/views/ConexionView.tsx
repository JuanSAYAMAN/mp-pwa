import React, { useState } from 'react';
import { ConnectionState, ServerStatusResponse } from '../types';
import {
  Database,
  Shield,
  Key,
  Link,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  Smartphone,
  Eye,
  EyeOff,
  RefreshCw,
  FileCode,
  Lock,
  Layers,
} from 'lucide-react';
import { RECOMMENDED_APPS_SCRIPT_CODE } from '../services/agendaMpService';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface ConexionViewProps {
  serverStatus: ServerStatusResponse | null;
  connectionStatus: ConnectionState;
  isDemoMode: boolean;
  onToggleDemoMode: (enabled: boolean) => void;
  onSaveConfig: (scriptUrl: string, authToken: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onDisconnect: () => Promise<void>;
  onRefreshData: () => void;
  isRefreshing: boolean;
  isAuthenticated: boolean;
  onOpenLogin: () => void;
}

export const ConexionView: React.FC<ConexionViewProps> = ({
  serverStatus,
  connectionStatus,
  isDemoMode,
  onToggleDemoMode,
  onSaveConfig,
  onDisconnect,
  onRefreshData,
  isRefreshing,
  isAuthenticated,
  onOpenLogin,
}) => {
  const [scriptUrlInput, setScriptUrlInput] = useState('');
  const [authTokenInput, setAuthTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | null; message: string }>({
    type: null,
    message: '',
  });
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeTab, setActiveTab] = useState<'estado' | 'configuracion' | 'guia' | 'instalacion'>('estado');

  const handleCopyScript = () => {
    navigator.clipboard.writeText(RECOMMENDED_APPS_SCRIPT_CODE);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scriptUrlInput.trim()) {
      setFeedback({ type: 'error', message: 'Por favor ingresa la URL de tu Google Apps Script.' });
      return;
    }

    setIsTesting(true);
    setFeedback({ type: null, message: '' });

    try {
      const result = await onSaveConfig(scriptUrlInput.trim(), authTokenInput.trim());
      if (result.ok) {
        setFeedback({
          type: 'success',
          message: result.message || '¡Conexión verificada exitosamente con Agenda MP!',
        });
        setScriptUrlInput('');
        setAuthTokenInput('');
      } else {
        setFeedback({
          type: 'error',
          message: result.error || 'No se pudo verificar la conexión con el script.',
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Error de red al intentar verificar el script.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const getStatusBadge = () => {
    if (isDemoMode) {
      return (
        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          Modo Demostración (Datos simulados)
        </span>
      );
    }

    switch (connectionStatus) {
      case 'connected':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-[#63B21F] border border-emerald-500/40">
            <CheckCircle className="w-3.5 h-3.5 text-[#63B21F]" />
            Conectada con Agenda MP
          </span>
        );
      case 'disconnected':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/20 text-[#E70006] border border-red-500/40">
            <XCircle className="w-3.5 h-3.5 text-[#E70006]" />
            Desconectada (Error de enlace)
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Pendiente de configuración
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200 text-left">
      {/* Title */}
      <div>
        <h1 className="text-xl font-black text-white">Centro de Conexión y Seguridad</h1>
        <p className="text-xs text-zinc-400">
          Enlace independiente y de solo lectura con Google Sheets (Agenda MP)
        </p>
      </div>

      {/* Nav Sub-Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('estado')}
          className={`flex-1 min-w-[90px] py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'estado' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Estado Actual
        </button>
        <button
          onClick={() => setActiveTab('configuracion')}
          className={`flex-1 min-w-[90px] py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'configuracion' ? 'bg-[#1C469B] text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Vincular Script
        </button>
        <button
          onClick={() => setActiveTab('guia')}
          className={`flex-1 min-w-[90px] py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'guia' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Guía Apps Script
        </button>
        <button
          onClick={() => setActiveTab('instalacion')}
          className={`flex-1 min-w-[90px] py-1.5 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
            activeTab === 'instalacion' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Instalar en Móvil
        </button>
      </div>

      {/* TAB 1: ESTADO ACTUAL */}
      {activeTab === 'estado' && (
        <div className="space-y-4">
          {/* Main Status Card */}
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Estado de Enlace</p>
                <div className="mt-1">{getStatusBadge()}</div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={onRefreshData}
                  disabled={isRefreshing}
                  className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#1C469B]' : ''}`} />
                  <span>Probar enlace</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-800 text-xs">
              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Fuente Oficial de Datos</span>
                <p className="text-white font-medium mt-0.5 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#1C469B]" />
                  Google Sheets: "Agenda MP"
                </p>
                <p className="text-[10px] text-zinc-400">Pestañas: Datos, Notas, Config</p>
              </div>

              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Modo de Operación</span>
                <p className="text-[#63B21F] font-semibold mt-0.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Estrictamente Solo Lectura (Fase 1)
                </p>
                <p className="text-[10px] text-zinc-400">Sin permisos de escritura o borrado en Sheets</p>
              </div>

              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">URL de Servicio Configurada</span>
                <p className="text-zinc-300 font-mono text-[11px] mt-0.5 truncate">
                  {serverStatus?.maskedUrl || 'Ninguna URL configurada aún'}
                </p>
              </div>

              <div>
                <span className="text-[10px] text-zinc-400 uppercase font-semibold">Última Sincronización</span>
                <p className="text-zinc-300 text-xs mt-0.5">
                  {serverStatus?.lastSync
                    ? new Date(serverStatus.lastSync).toLocaleString('es-MX')
                    : 'Sin sincronización previa'}
                </p>
              </div>
            </div>

            {serverStatus?.lastError && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-900/50 text-xs text-red-300 flex items-start gap-2">
                <XCircle className="w-4 h-4 text-[#E70006] shrink-0 mt-0.5" />
                <p>{serverStatus.lastError}</p>
              </div>
            )}
          </div>

          {/* Authorized Users Card */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#1C469B]" />
                Usuarios Autorizados Exclusivos (2)
              </h3>
              <span className="text-[10px] text-zinc-400">Acceso Privado</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1C469B] to-[#2D68E2] text-white flex items-center justify-center font-bold text-xs">
                  JD
                </div>
                <div>
                  <p className="font-bold text-white">Juan David</p>
                  <p className="text-[10px] text-zinc-400">Director / Propietario (juandavidsamu96@gmail.com)</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800/80 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E70006] to-pink-600 text-white flex items-center justify-center font-bold text-xs">
                  A
                </div>
                <div>
                  <p className="font-bold text-white">Alicia</p>
                  <p className="text-[10px] text-zinc-400">Coordinadora de Producción</p>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-zinc-400">
              * La aplicación no permite registro público. Las credenciales y sesiones se validan a nivel de servidor sin exponer tokens en el dispositivo del cliente.
            </p>
          </div>

          {/* Demo Mode Toggle for visual review */}
          <div className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-white">Modo Demostración / Inspección Visual</h4>
                <p className="text-[11px] text-zinc-400">
                  Activa un conjunto de datos ficticios para evaluar el diseño de las pantallas mientras preparas la URL de tu Google Apps Script.
                </p>
              </div>

              <button
                onClick={() => onToggleDemoMode(!isDemoMode)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isDemoMode
                    ? 'bg-amber-500 text-black hover:bg-amber-400'
                    : 'bg-zinc-800 text-zinc-300 hover:text-white'
                }`}
              >
                {isDemoMode ? 'Desactivar Modo Muestra' : 'Activar Modo Muestra'}
              </button>
            </div>
            {isDemoMode && (
              <p className="text-[10px] text-amber-300 font-medium">
                ⚠️ Actualmente estás viendo datos ficticios de prueba. Al desactivarlo, verás el estado real de tu conexión.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: VINCULAR SCRIPT */}
      {activeTab === 'configuracion' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link className="w-4 h-4 text-[#1C469B]" />
                Vincular URL de Google Apps Script
              </h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Ingresa la URL del Web App de Google Apps Script desplegado desde tu hoja de cálculo "Agenda MP" y tu token de seguridad. La URL y el token se almacenan de forma segura en el servidor proxy y jamás se expondrán en el cliente Android.
              </p>
            </div>

            {!isAuthenticated && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3">
                <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-amber-300">Autenticación requerida para vincular</p>
                  <p className="text-[11px] text-zinc-300 mt-0.5">
                    Para proteger los endpoints del servidor, debes autenticarte como Juan David o Alicia antes de guardar o modificar la conexión.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="mt-2 px-3 py-1.5 rounded-lg bg-[#1C469B] text-white text-xs font-bold hover:bg-[#2D68E2] transition"
                  >
                    Iniciar Sesión Ahora
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-200">
                  URL del Web App (doGet)
                </label>
                <input
                  type="url"
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-400 focus:border-[#1C469B] focus:ring-1 focus:ring-[#1C469B] outline-none font-mono"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-200">
                    Token de Solo Lectura (Opcional si tu script lo requiere)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowToken(!showToken)}
                    className="text-[10px] text-zinc-400 hover:text-white flex items-center gap-1"
                  >
                    {showToken ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showToken ? 'Ocultar' : 'Mostrar'}</span>
                  </button>
                </div>
                <input
                  type={showToken ? 'text' : 'password'}
                  value={authTokenInput}
                  onChange={(e) => setAuthTokenInput(e.target.value)}
                  placeholder="Token secreto definido en tu script"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-400 focus:border-[#1C469B] focus:ring-1 focus:ring-[#1C469B] outline-none font-mono"
                />
              </div>

              {feedback.message && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                    feedback.type === 'success'
                      ? 'bg-emerald-950/40 border border-emerald-900/50 text-[#63B21F]'
                      : 'bg-red-950/40 border border-red-900/50 text-[#E70006]'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <p>{feedback.message}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isTesting}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1C469B] to-[#2D68E2] hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {isTesting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verificando conexión en vivo...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Probar y Guardar Enlace</span>
                    </>
                  )}
                </button>

                {serverStatus?.configured && (
                  <button
                    type="button"
                    onClick={onDisconnect}
                    className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 font-semibold"
                  >
                    Desconectar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: GUÍA DE APPS SCRIPT */}
      {activeTab === 'guia' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-[#63B21F]" />
                  Script de Solo Lectura para Agenda MP
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Código 100% seguro y no invasivo que lee las pestañas Datos, Notas y Config sin tocar tu producción.
                </p>
              </div>

              <button
                onClick={handleCopyScript}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-semibold flex items-center gap-1.5 transition"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5 text-[#63B21F]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? '¡Copiado!' : 'Copiar código'}</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 space-y-2">
              <p className="font-bold text-white">Pasos para implementarlo en Google Sheets:</p>
              <ol className="list-decimal list-inside space-y-1.5 text-zinc-400 pl-1">
                <li>Abre tu hoja de cálculo <strong>"Agenda MP"</strong> en Google Drive.</li>
                <li>Haz clic en el menú <strong>Extensiones &gt; Apps Script</strong>.</li>
                <li>Haz clic en <strong>+ (Agregar archivo)</strong> y nombra el archivo <code className="text-zinc-200">ApiSoloLectura.gs</code> (así no tocas tu código actual).</li>
                <li>Pega el código de abajo y coloca tu <code className="text-amber-300">TOKEN_SECRETO</code>.</li>
                <li>Haz clic en <strong>Implementar &gt; Nueva implementación</strong>.</li>
                <li>Tipo: <strong>Aplicación web</strong>. Ejecutar como: <em>Yo</em>. Quién tiene acceso: <em>Cualquier usuario</em>.</li>
                <li>Copia la URL resultante y pégala en la pestaña <strong>Vincular Script</strong> de esta app.</li>
              </ol>
            </div>

            {/* Code Snippet Box */}
            <div className="relative">
              <pre className="p-3 rounded-xl bg-black border border-zinc-800/80 text-[11px] text-zinc-300 font-mono overflow-x-auto max-h-72">
                {RECOMMENDED_APPS_SCRIPT_CODE}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INSTALACIÓN EN MÓVIL */}
      {activeTab === 'instalacion' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-700 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-[#2D68E2]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Instalar en tu teléfono Android</h3>
                <p className="text-zinc-400">Acceso directo como aplicación nativa en tu pantalla de inicio</p>
              </div>
            </div>

            <div className="space-y-3 text-zinc-300">
              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <p className="font-bold text-white">¿Cómo instalar en Google Chrome para Android?</p>
                <ol className="list-decimal list-inside space-y-1.5 text-zinc-400 pl-1">
                  <li>Abre esta URL en <strong>Google Chrome</strong> desde tu teléfono.</li>
                  <li>Toca el botón de <strong>los tres puntos (⋮)</strong> en la esquina superior derecha.</li>
                  <li>Elige <strong>"Instalar aplicación"</strong> o <strong>"Agregar a la pantalla principal"</strong>.</li>
                  <li>Listo. Se creará el ícono oficial de <strong>MEGAPIXEL</strong> y se ejecutará a pantalla completa sin barras de navegador.</li>
                </ol>
              </div>

              <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-2">
                <p className="font-bold text-white">¿Cómo funciona para Alicia?</p>
                <p className="text-zinc-400 leading-relaxed">
                  Alicia solo debe abrir el mismo enlace en su teléfono Android o iPhone y seguir los mismos pasos para tener la app en su inicio. Desde el menú superior de la app, puede alternar entre su perfil y el de Juan David.
                </p>
              </div>

              <div className="pt-2">
                <PWAInstallButton />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
