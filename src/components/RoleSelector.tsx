import React, { useState } from 'react';
import { PenTool, Eye, UserCheck, ChevronRight, ChevronDown, CheckSquare, BarChart2, ShieldAlert, PlusCircle, CheckCircle2 } from 'lucide-react';
import { Role } from '../types';

interface RoleSelectorProps {
  authorizedRole: Role;
  onSelectRole: (role: Role, defaultTab?: string) => void;
}

export default function RoleSelector({ authorizedRole, onSelectRole }: RoleSelectorProps) {
  const [activeAccordion, setActiveAccordion] = useState<'coordinadora' | 'analista' | null>(null);

  const toggleAccordion = (accordion: 'coordinadora' | 'analista') => {
    setActiveAccordion(prev => (prev === accordion ? null : accordion));
  };

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col xl:flex-row items-center gap-12 py-8 animate-fade-in px-4">
      
      {/* Left side: Role selectors */}
      <div className="flex-1 w-full max-w-3xl flex flex-col gap-8">
        
        {/* Title */}
        <div className="text-center xl:text-left">
          <h2 className="text-3xl font-extrabold text-[#003A96] sm:text-4xl tracking-tight leading-tight">
            Seleccione su Rol para Ingresar
          </h2>
          <p className="mt-4 text-[#43474E] text-base leading-relaxed max-w-xl xl:max-w-none">
            Acceda a las herramientas específicas de su departamento para gestionar, supervisar y controlar el ciclo de vida de los procesos institucionales del banco.
          </p>
        </div>

        {/* Roles Cards Container */}
        <div className="flex flex-col gap-4">
          
          {/* Card: Solicitante (Direct Click) */}
          <div
            onClick={() => onSelectRole('SOLICITANTE')}
            className="group bg-white border border-[#E1E7EE] hover:border-[#003A96] rounded-xl p-5 hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-between"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-lg bg-[#003A96]/10 flex items-center justify-center text-[#003A96] group-hover:scale-105 transition-transform">
                <PenTool className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#1A1C1E] group-hover:text-[#003A96] transition-colors">
                  Solicitante
                </h3>
                <p className="text-sm text-[#43474E] mt-0.5">
                  Gestione sus solicitudes de procesos y cree nuevos requerimientos de documentos.
                </p>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-[#73777F] group-hover:text-[#003A96] group-hover:translate-x-1 transition-all" />
          </div>

          {/* Card: Coordinadora (Accordion) */}
          {(authorizedRole === 'COORDINADORA' || authorizedRole === 'ADMIN') && (
            <div
              className={`bg-white border rounded-xl p-5 transition-all duration-300 ${
                activeAccordion === 'coordinadora' ? 'border-[#003A96] shadow-md' : 'border-[#E1E7EE] hover:border-[#003A96]'
              }`}
            >
              <div
                onClick={() => toggleAccordion('coordinadora')}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg bg-[#003A96]/10 flex items-center justify-center text-[#003A96]">
                    <Eye className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1A1C1E]">
                      Coordinadora
                    </h3>
                    <p className="text-sm text-[#43474E] mt-0.5">
                      Supervisión, evaluación y asignación de flujos de trabajo institucionales.
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-6 h-6 text-[#73777F] transition-transform duration-300 ${
                    activeAccordion === 'coordinadora' ? 'rotate-180 text-[#003A96]' : ''
                  }`}
                />
              </div>

              {/* Accordion Content */}
              {activeAccordion === 'coordinadora' && (
                <div className="mt-5 pt-4 border-t border-[#E1E7EE] grid grid-cols-1 md:grid-cols-2 gap-3 transition-opacity">
                  <button
                    onClick={() => onSelectRole('COORDINADORA', 'asignar')}
                    className="flex items-center justify-center gap-2.5 bg-[#003A96] text-white py-3 px-4 rounded-lg font-semibold hover:bg-[#002D75] transition-all active:scale-95 text-sm"
                  >
                    <CheckSquare className="w-4.5 h-4.5" />
                    Solicitudes a Asignar
                  </button>
                  <button
                    onClick={() => onSelectRole('COORDINADORA', 'revisar')}
                    className="flex items-center justify-center gap-2.5 border-2 border-[#003A96] text-[#003A96] py-3 px-4 rounded-lg font-semibold hover:bg-[#003A96]/5 transition-all active:scale-95 text-sm"
                  >
                    <Eye className="w-4.5 h-4.5" />
                    Revisar Solicitudes Internas
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Card: Analista (Accordion) */}
          {(authorizedRole === 'ANALISTA' || authorizedRole === 'COORDINADORA' || authorizedRole === 'ADMIN') && (
            <div
              className={`bg-white border rounded-xl p-5 transition-all duration-300 ${
                activeAccordion === 'analista' ? 'border-[#003A96] shadow-md' : 'border-[#E1E7EE] hover:border-[#003A96]'
              }`}
            >
              <div
                onClick={() => toggleAccordion('analista')}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg bg-[#003A96]/10 flex items-center justify-center text-[#003A96]">
                    <UserCheck className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#1A1C1E]">
                      Analista
                    </h3>
                    <p className="text-sm text-[#43474E] mt-0.5">
                      Ejecución, estructuración técnica, publicación y cierre de requerimientos operativos.
                    </p>
                  </div>
                </div>
                <ChevronDown
                  className={`w-6 h-6 text-[#73777F] transition-transform duration-300 ${
                    activeAccordion === 'analista' ? 'rotate-180 text-[#003A96]' : ''
                  }`}
                />
              </div>

              {/* Accordion Content */}
              {activeAccordion === 'analista' && (
                <div className="mt-5 pt-4 border-t border-[#E1E7EE] flex flex-col gap-3 transition-opacity">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <button
                      onClick={() => onSelectRole('ANALISTA', 'estado')}
                      className="flex items-center justify-center gap-2.5 bg-[#003A96] text-white py-3 px-4 rounded-lg font-semibold hover:bg-[#002D75] transition-all active:scale-95 text-sm"
                    >
                      <BarChart2 className="w-4.5 h-4.5" />
                      Estado de Solicitudes
                    </button>
                    <button
                      onClick={() => onSelectRole('ANALISTA', 'finalizadas')}
                      className="flex items-center justify-center gap-2.5 bg-[#003A96] text-white py-3 px-4 rounded-lg font-semibold hover:bg-[#002D75] transition-all active:scale-95 text-sm"
                    >
                      <CheckCircle2 className="w-4.5 h-4.5" />
                      Solicitudes Finalizadas
                    </button>
                  </div>
                  <button
                    onClick={() => onSelectRole('ANALISTA', 'ingresar')}
                    className="w-full flex items-center justify-center gap-2.5 border-2 border-[#003A96] text-[#003A96] py-3 px-4 rounded-lg font-semibold hover:bg-[#003A96]/5 transition-all active:scale-95 text-sm"
                  >
                    <PlusCircle className="w-4.5 h-4.5" />
                    Ingresar Solicitudes Internas
                  </button>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer info badge */}
        <div className="inline-flex items-center gap-2 self-center xl:self-start px-4 py-1.5 bg-[#E1E7EE]/60 rounded-full border border-[#c4c6d4] text-[12px] text-[#43474E] font-medium mt-2">
          <ShieldAlert className="w-4 h-4 text-[#003A96]" />
          <span>Acceso seguro respaldado por políticas de control interno</span>
        </div>

      </div>

      {/* Right side: Elegant corporate illustration decoration */}
      <div className="hidden xl:block flex-1 w-full max-w-sm">
        <div className="relative group">
          <div className="absolute -inset-1.5 bg-[#003A96]/10 rounded-2xl blur-lg group-hover:bg-[#003A96]/20 transition duration-1000"></div>
          <div className="relative bg-white border border-[#E1E7EE] p-5 rounded-2xl shadow-xl flex items-center justify-center">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAnmy3KzDnfMrv7z6bkgLGEF3-iLSLm2LNUODGZYMiG9rGiXGcnlkD6UxeZWIbtsW1yg2mYFkalJEPnN6cvDN5YgalAWPty1LfIdAXDbE1VhKLim-gbn4d0auJuhMIpWzAAWp2gBhxR26cgcl80lepkSBqvsCT2V2lO9GwPbXrDyldKbd-GMlm16r6ifbNyTEGQOs7aZHr_mk8EPsXlTBsckL4Rx-X4NiZS4rfbgRRSHQQJME6d1Fmqi1MFaSATrAmKABL2rsqyUw"
              alt="Banco Integral Optimización de Procesos"
              className="w-full h-auto max-h-[380px] object-contain rounded-xl select-none"
            />
          </div>
        </div>
      </div>

    </div>
  );
}
