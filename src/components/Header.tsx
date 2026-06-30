import React from 'react';
import { Landmark, HelpCircle, User, LogOut, Home, ArrowLeft } from 'lucide-react';
import { Role } from '../types';

interface HeaderProps {
  currentRole: Role;
  authorizedRole: Role;
  currentScreen: string;
  onChangeRole: (role: Role) => void;
  onBack?: () => void;
  onOpenHelp: () => void;
  onOpenProfile: () => void;
  currentUserEmail: string;
}

export default function Header({
  currentRole,
  authorizedRole,
  currentScreen,
  onChangeRole,
  onBack,
  onOpenHelp,
  onOpenProfile,
  currentUserEmail
}: HeaderProps) {
  return (
    <header className="fixed top-0 left-0 w-full h-16 bg-[#003A96] text-white flex items-center justify-between px-6 z-50 shadow-md">
      <div className="flex items-center gap-4">
        {currentRole !== 'GUEST' && (authorizedRole !== 'SOLICITANTE' || (currentScreen !== 'DASHBOARD' && currentScreen !== 'SELECTOR')) && (
          <button
            onClick={() => {
              if (onBack) {
                onBack();
              } else {
                onChangeRole('GUEST');
              }
            }}
            className="text-white hover:bg-white/10 p-2 rounded-full transition-all flex items-center justify-center mr-1"
            title="Regresar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        
        {/* Logo Container */}
        <div className="bg-white px-2 py-1 rounded flex items-center justify-center shadow-inner">
          <div className="flex items-center gap-1">
            <Landmark className="w-5 h-5 text-[#003A96]" />
            <span className="text-[#003A96] font-extrabold text-xs tracking-tight select-none">
              BANCO INTEGRAL
            </span>
          </div>
        </div>
        
        <div className="h-6 w-px bg-white/20 hidden md:block"></div>
        
        <div className="flex flex-col">
          <span className="font-bold text-sm tracking-wide hidden md:block uppercase select-none">
            Portal de Unidad de Procesos
          </span>
          {currentRole !== 'GUEST' && (
            <span className="text-[10px] text-white/70 select-none hidden md:block">
              Voz del Cliente Interno & Calidad
            </span>
          )}
        </div>
      </div>

      {currentRole !== 'GUEST' && (
        <div className="hidden sm:flex items-center bg-[#002D75] px-3 py-1 rounded-full text-xs font-medium text-white/90 gap-1.5 mr-auto ml-6 animate-fade-in border border-white/10">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Sesión activa: <strong className="text-white">{currentRole}</strong></span>
        </div>
      )}

      {/* Action Buttons Group */}
      <div className="flex items-center gap-3">
        {currentRole !== 'GUEST' && authorizedRole !== 'SOLICITANTE' && (
          <button
            onClick={() => onChangeRole('GUEST')}
            className="text-white hover:bg-white/10 p-2 rounded-full transition-colors flex items-center justify-center"
            title="Inicio / Selección de Rol"
          >
            <Home className="w-5 h-5" />
          </button>
        )}
        
        <button
          onClick={onOpenHelp}
          className="text-white hover:bg-white/10 p-2 rounded-full transition-colors flex items-center justify-center"
          title="Ayuda de Procesos"
        >
          <HelpCircle className="w-5 h-5" />
        </button>


        <button
          onClick={onOpenProfile}
          className="text-white hover:bg-white/10 p-2 rounded-full transition-colors flex items-center justify-center"
          title={`Usuario: ${currentUserEmail}`}
        >
          <User className="w-5 h-5" />
        </button>

        {currentRole !== 'GUEST' && authorizedRole !== 'SOLICITANTE' && (
          <button
            onClick={() => onChangeRole('GUEST')}
            className="text-white hover:bg-white/10 p-2 rounded-full transition-colors flex items-center justify-center"
            title="Cerrar sesión"
          >
            <LogOut className="w-5 h-5 text-red-300" />
          </button>
        )}
      </div>
    </header>
  );
}
