import React, { useState } from 'react';
import { AppUser } from '../types';
import { Lock, Shield, Eye, EyeOff, AlertCircle, CheckCircle, Smartphone } from 'lucide-react';
import { AgendaMpService } from '../services/agendaMpService';

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onAuthenticated: (user: AppUser) => void;
  defaultUserId?: 'juan_david' | 'alicia';
  users: AppUser[];
  onActivateDemoMode?: () => void;
  canDismiss?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthenticated,
  defaultUserId = 'juan_david',
  users,
  onActivateDemoMode,
  canDismiss = true,
}) => {
  const [selectedUser, setSelectedUser] = useState<'juan_david' | 'alicia'>(defaultUserId);
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setErrorMessage('Por favor ingresa tu clave de acceso.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    const res = await AgendaMpService.login(selectedUser, passcode.trim());

    setIsLoading(false);

    if (res.ok && res.user) {
      setPasscode('');
      onAuthenticated(res.user);
      if (onClose) onClose();
    } else {
      setErrorMessage(res.error || 'Clave de acceso incorrecta para el usuario seleccionado.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-2xl relative text-left">
        {/* Studio Badge */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-700 mx-auto flex items-center justify-center mb-3 shadow-inner relative">
            <div className="w-7 h-7 rounded-full border border-[#1C469B]/40 flex items-center justify-center">
              <Lock className="w-4 h-4 text-[#E70006]" />
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">MEGAPIXEL AUDIOVISUAL</span>
          <h2 className="text-lg font-black text-white mt-0.5">Acceso Privado Exclusivo</h2>
          <p className="text-xs text-zinc-400 mt-0.5">Autenticación segura del lado del servidor</p>
        </div>

        {/* User Selection Pills */}
        <div className="flex gap-2 p-1 rounded-xl bg-zinc-950 border border-zinc-800 mb-4">
          {users.map((u) => {
            const isSelected = selectedUser === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setSelectedUser(u.id);
                  setErrorMessage('');
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  isSelected
                    ? u.id === 'juan_david'
                      ? 'bg-[#1C469B] text-white shadow-md'
                      : 'bg-gradient-to-r from-[#E70006] to-pink-600 text-white shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : 'bg-zinc-600'}`} />
                <span>{u.name}</span>
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-zinc-300">
                Clave de acceso para {selectedUser === 'juan_david' ? 'Juan David' : 'Alicia'}
              </label>
              <button
                type="button"
                onClick={() => setShowPasscode(!showPasscode)}
                className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1"
              >
                {showPasscode ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPasscode ? 'Ocultar' : 'Mostrar'}</span>
              </button>
            </div>

            <div className="relative">
              <input
                type={showPasscode ? 'text' : 'password'}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Ingresa tu clave de acceso..."
                autoFocus
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-400 focus:border-[#1C469B] focus:ring-1 focus:ring-[#1C469B] outline-none font-mono"
              />
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-900/50 text-xs text-[#E70006] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-tight">{errorMessage}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1C469B] to-[#2D68E2] text-white font-bold text-xs shadow-lg hover:brightness-110 active:scale-95 transition disabled:opacity-50"
          >
            {isLoading ? 'Verificando con el servidor...' : 'Iniciar Sesión Segura'}
          </button>
        </form>

        {/* Security Notice */}
        <div className="mt-4 pt-3 border-t border-zinc-800/80 text-[10px] text-zinc-400 flex items-start gap-2">
          <Shield className="w-3.5 h-3.5 text-[#63B21F] shrink-0 mt-0.5" />
          <p>
            Autenticación con protección anti-fuerza bruta. Ninguna credencial se transmite a servicios de terceros.
          </p>
        </div>

        {/* Demo Mode Bypass for visual review */}
        {onActivateDemoMode && (
          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={onActivateDemoMode}
              className="text-[11px] text-amber-400 hover:text-amber-300 underline font-medium"
            >
              Inspeccionar diseño en Modo Muestra (Datos ficticios)
            </button>
          </div>
        )}

        {canDismiss && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-3 w-full py-1.5 text-xs text-zinc-400 hover:text-white"
          >
            Cancelar
          </button>
        )}
      </div>
    </div>
  );
};
