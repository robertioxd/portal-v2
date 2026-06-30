/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { HelpCircle, User, LogOut, CheckCircle, Info, ChevronRight, X, Sparkles, Shield, Bookmark, MapPin, Building, Globe } from 'lucide-react';
import { Solicitud, RequestState } from './types';
import { getStoredSolicitudes, saveStoredSolicitudes } from './data';
import { api, isUsingRealSheets, checkServerConfig } from './services/api';

// Subcomponents
import Header from './components/Header';
import RoleSelector from './components/RoleSelector';
import SolicitanteDashboard from './components/SolicitanteDashboard';
import CoordinadoraDashboard from './components/CoordinadoraDashboard';
import AnalistaDashboard from './components/AnalistaDashboard';
import SolicitudDetail from './components/SolicitudDetail';
import SolicitudForm from './components/SolicitudForm';
import LoginPage from './components/LoginPage';

export default function App() {
  // Master persistent state of database
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  
  // Navigation states
  const [currentRole, setCurrentRole] = useState<'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA' | 'GUEST'>('GUEST');
  const [authorizedRole, setAuthorizedRole] = useState<'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA' | 'ADMIN' | 'GUEST'>('GUEST');
  const [currentScreen, setCurrentScreen] = useState<'SELECTOR' | 'DASHBOARD' | 'DETAIL' | 'FORM'>('SELECTOR');
  
  // Selection states
  const [selectedSolicitud, setSelectedSolicitud] = useState<Solicitud | null>(null);
  const [editingSolicitud, setEditingSolicitud] = useState<Solicitud | null>(null);
  const [defaultTab, setDefaultTab] = useState<string>('');

  // Floating helper dialog states
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Authenticated user details
  const [currentUserProfile, setCurrentUserProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // User credentials configuration
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('bi_authenticated') === 'true';
  });
  const [currentUserEmail, setCurrentUserEmail] = useState<string>(() => {
    return localStorage.getItem('bi_user_email') || 'j.robertosanabria29@gmail.com';
  });
  const [currentUserName, setCurrentUserName] = useState<string>(() => {
    return localStorage.getItem('bi_user_name') || 'Roberto Sanabria';
  });

  const handleLoginSuccess = (email: string, name: string) => {
    setCurrentUserEmail(email);
    setCurrentUserName(name);
    setIsAuthenticated(true);
    localStorage.setItem('bi_authenticated', 'true');
    localStorage.setItem('bi_user_email', email);
    localStorage.setItem('bi_user_name', name);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentRole('GUEST');
    setAuthorizedRole('GUEST');
    setCurrentUserProfile(null);
    setCurrentScreen('SELECTOR');
    setShowProfileModal(false);
    localStorage.removeItem('bi_authenticated');
  };

  // Load from Sheets API (with local fallback handled in API wrapper) on mount or credential updates
  const loadData = async () => {
    setIsLoading(true);
    try {
      const list = await api.fetchSolicitudes();
      setSolicitudes(list);
    } catch (err) {
      console.error("Failed to fetch data from API:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const initApp = async () => {
      // Check server config first
      await checkServerConfig();
      if (!active) return;
      
      if (isAuthenticated) {
        // Load data safely
        try {
          setIsLoading(true);
          const list = await api.fetchSolicitudes();
          if (!active) return;
          setSolicitudes(list);
        } catch (err) {
          console.error("Failed to fetch solicitudes:", err);
        } finally {
          if (active) setIsLoading(false);
        }

        // Retrieve dynamic user role from DimUsuarios Sheets API
        try {
          setIsLoading(true);
          const profile = await api.verifyAuth(currentUserEmail, currentUserName);
          if (!active) return;
          if (profile && profile.role) {
            setCurrentUserProfile(profile);
            const rawRole = profile.role;
            setAuthorizedRole(rawRole as any);
            if (rawRole === 'SOLICITANTE') {
              setCurrentRole('SOLICITANTE');
              setCurrentScreen('DASHBOARD');
            } else {
              setCurrentRole('GUEST');
              setCurrentScreen('SELECTOR');
            }
          }
        } catch (err) {
          console.error("Sheets authentication access verification error:", err);
        } finally {
          if (active) setIsLoading(false);
        }
      }
    };
    initApp();
    return () => {
      active = false;
    };
  }, [isAuthenticated, currentUserEmail, currentUserName]);

  // Shield against unauthorized roles (RBAC Guard)
  useEffect(() => {
    if (isAuthenticated) {
      if (authorizedRole === 'SOLICITANTE' && currentRole !== 'SOLICITANTE') {
        setCurrentRole('SOLICITANTE');
        setCurrentScreen('DASHBOARD');
      } else if (authorizedRole === 'ANALISTA' && currentRole === 'COORDINADORA') {
        setCurrentRole('ANALISTA');
        setCurrentScreen('DASHBOARD');
      }
    }
  }, [authorizedRole, currentRole, isAuthenticated]);

  // Safe save state helper (local fallback updates)
  const updateSolicitudes = async (newList: Solicitud[]) => {
    setSolicitudes(newList);
    saveStoredSolicitudes(newList);
  };

  // Nav actions
  const handleRoleSelect = (role: 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA', tab?: string) => {
    // RBAC validation
    if (role === 'COORDINADORA' && authorizedRole !== 'COORDINADORA' && authorizedRole !== 'ADMIN') return;
    if (role === 'ANALISTA' && authorizedRole !== 'ANALISTA' && authorizedRole !== 'COORDINADORA' && authorizedRole !== 'ADMIN') return;

    setCurrentRole(role);
    if (tab) setDefaultTab(tab);
    setCurrentScreen('DASHBOARD');
  };

  const handleRoleChange = (role: 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA' | 'GUEST') => {
    if (authorizedRole === 'SOLICITANTE') {
      setCurrentRole('SOLICITANTE');
      setCurrentScreen('DASHBOARD');
      return;
    }
    // RBAC validation
    if (role === 'COORDINADORA' && authorizedRole !== 'COORDINADORA' && authorizedRole !== 'ADMIN') return;
    if (role === 'ANALISTA' && authorizedRole !== 'ANALISTA' && authorizedRole !== 'COORDINADORA' && authorizedRole !== 'ADMIN') return;

    setCurrentRole(role);
    if (role === 'GUEST') {
      setCurrentScreen('SELECTOR');
      setSelectedSolicitud(null);
    } else {
      setCurrentScreen('DASHBOARD');
    }
  };

  const handleBack = () => {
    if (currentScreen === 'DETAIL' || currentScreen === 'FORM') {
      setCurrentScreen('DASHBOARD');
      setSelectedSolicitud(null);
      setEditingSolicitud(null);
    } else if (currentScreen === 'DASHBOARD') {
      if (authorizedRole === 'SOLICITANTE') {
        return;
      }
      setCurrentRole('GUEST');
      setCurrentScreen('SELECTOR');
      setSelectedSolicitud(null);
      setEditingSolicitud(null);
    }
  };

  const handleBackToSelector = () => {
    if (authorizedRole === 'SOLICITANTE') {
      return;
    }
    setCurrentRole('GUEST');
    setCurrentScreen('SELECTOR');
    setSelectedSolicitud(null);
    setEditingSolicitud(null);
  };

  const handleSelectSolicitud = (solicitud: Solicitud) => {
    setSelectedSolicitud(solicitud);
    setCurrentScreen('DETAIL');
  };

  // 3-step assistant submission (Solicitante)
  const handleSaveNewSolicitud = async (payload: Partial<Solicitud>, realFiles?: File[]) => {
    setIsLoading(true);
    try {
      if (editingSolicitud) {
        const originalIdNegocio = editingSolicitud.idNegocio || editingSolicitud.id.split('-').slice(0, 2).join('-');
        const correctPayload = {
          ...payload,
          solicitanteNombre: currentUserName,
          correoSolicitante: currentUserEmail,
          fk_ID_UsuarioSolicitante: currentUserProfile?.id,
          oldUniqueId: editingSolicitud.id,
          idNegocio: originalIdNegocio,
          comentariosAdicionales: payload.comentariosAdicionales || '',
        };
        await api.corregirSolicitud(correctPayload, realFiles || []);
      } else {
        const freshPayload = {
          ...payload,
          solicitanteNombre: currentUserName,
          correoSolicitante: currentUserEmail,
          fk_ID_UsuarioSolicitante: currentUserProfile?.id,
        };
        await api.createSolicitud(freshPayload, realFiles || []);
      }
      setEditingSolicitud(null);
      setCurrentScreen('DASHBOARD');
      setDefaultTab('estado');
      // Live reload requests list from database
      await loadData();
    } catch (err: any) {
      console.error(err);
      alert(`Error de Conexión: No se pudo guardar la solicitud en el servidor. Detalle: ${err.message || err}`);
      // Fallback local save in case we are in offline preview mode
      const newId = `${2600 + Math.floor(Math.random() * 99)}-${Math.floor(Math.random() * 80 + 10)}UP`;
      const newRecord: Solicitud = {
        id: newId,
        idNegocio: newId.split('-')[0] + 'UP',
        solicitante: currentUserName,
        correoSolicitante: currentUserEmail,
        gerencia: currentUserProfile?.gerencia || 'GERENCIA DE TRANSFORMACION',
        area: currentUserProfile?.area || 'UNIDAD DE PROCESOS',
        clasificacion: payload.clasificacion || 'ACTUALIZACIÓN DE PLAN ANUAL',
        detalle: payload.detalle || 'Solicitud de documento editable',
        nombreDocumento: payload.nombreDocumento || 'Nuevo Documento Solicitado',
        nombreIniciativa: payload.nombreIniciativa || '',
        descripcionIniciativa: payload.descripcionIniciativa || '',
        comentariosAdicionales: payload.comentariosAdicionales || '',
        tipoDocumento: payload.tipoDocumento || '06-MANUAL',
        versionDocumento: payload.versionDocumento || 'V01',
        codigoDocumento: payload.codigoDocumento || 'SOP',
        fechaCreacion: new Date().toLocaleDateString('es-ES', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        fechaModificacion: new Date().toLocaleDateString('es-ES', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        estado: 'PENDIENTE',
        analistaAsignado: null,
        comentariosAnalista: '',
        solicitudCorrecta: '',
        solicitudComentario: '',
        linkGestionDocumental: '',
        linkUPS: '',
        adjuntos: payload.adjuntos || ['Nuevo_Requerimiento_Soporte.pdf']
      };

      const updated = [newRecord, ...solicitudes];
      updateSolicitudes(updated);
      setEditingSolicitud(null);
      setCurrentScreen('DASHBOARD');
      setDefaultTab('estado');
    } finally {
      setIsLoading(false);
    }
  };

  // Direct Analista publication creation or existing request update (Analista Tab 3)
  const handleSaveAnalistaPublication = async (payload: Partial<Solicitud>) => {
    setIsLoading(true);
    try {
      await api.publicarAnalista({
        uniqueId: payload.id!,
        rowIndex: payload._rowIndex,
        comentariosAnalista: payload.comentariosAnalista || 'Ficha de publicación registrada.',
        linkGestionDocumental: payload.linkGestionDocumental || '',
        linkUPS: payload.linkUPS || '',
        codigoDocumento: payload.codigoDocumento || 'MGC',
        versionDocumento: payload.versionDocumento || 'V01',
        fechaAutorizacion: payload.fechaAutorizacion || new Date().toISOString(),
        operador: currentUserEmail
      });
      // Refresh requests from backend
      await loadData();
    } catch (err: any) {
      console.error("Publication registration API failed. Running fallback.", err);
      alert(`Error de Conexión: No se pudo registrar la publicación en el servidor. Detalle: ${err.message || err}`);
      const index = solicitudes.findIndex(item => item.id === payload.id);
      if (index !== -1) {
        const existing = solicitudes[index];
        const updatedRecord: Solicitud = {
          ...existing,
          ...payload,
          estado: 'PUBLICACION_PENDIENTE',
          fechaModificacion: new Date().toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }),
        } as Solicitud;
        const updatedList = [...solicitudes];
        updatedList[index] = updatedRecord;
        updateSolicitudes(updatedList);
      } else {
        const newRecord: Solicitud = {
          id: payload.id || `2602-${Math.floor(80 + Math.random() * 20)}UP`,
          solicitante: 'Analista Documental',
          correoSolicitante: 'analista.documental@bancointegral.com.sv',
          gerencia: payload.gerencia || 'GERENCIA DE TECNOLOGIA',
          area: payload.area || 'DESARROLLO',
          clasificacion: payload.clasificacion || 'CREACIÓN DE NUEVO DOCUMENTO',
          detalle: 'Cierre de requerimiento',
          nombreDocumento: payload.nombreDocumento || 'Manual Técnico de Sistemas',
          nombreIniciativa: payload.nombreIniciativa || '',
          descripcionIniciativa: payload.descripcionIniciativa || '',
          comentariosAdicionales: payload.comentariosAdicionales || '',
          tipoDocumento: payload.tipoDocumento || '06-MANUAL',
          versionDocumento: payload.versionDocumento || 'V02',
          codigoDocumento: payload.codigoDocumento || 'MGC',
          fechaCreacion: new Date().toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }),
          fechaModificacion: new Date().toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }),
          fechaAutorizacion: payload.fechaAutorizacion,
          fechaPublicacion: payload.fechaPublicacion,
          estado: 'PUBLICACION_PENDIENTE',
          analistaAsignado: 'Manuel Hernández',
          comentariosAnalista: payload.comentariosAnalista || 'Publicación formal completada con éxito.',
          solicitudCorrecta: 'SI',
          solicitudComentario: 'Revisión técnica en regla',
          linkGestionDocumental: payload.linkGestionDocumental || '',
          linkUPS: payload.linkUPS || '',
          adjuntos: payload.adjuntos || []
        };
        const updated = [newRecord, ...solicitudes];
        updateSolicitudes(updated);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Modifying active state from Detail Panel Sidebar (e.g. assignment or status edit)
  const handleUpdateSolicitud = async (updated: Solicitud) => {
    setIsLoading(true);
    try {
      const existing = solicitudes.find(item => item.id === updated.id);
      if (!existing) return;

      // 1) Coordinator Assign or Quality Evaluation
      if (currentRole === 'COORDINADORA') {
        if (updated.analistaAsignado !== existing.analistaAsignado && updated.analistaAsignado) {
          const analistaId = updated.analistaAsignado.includes('Cindy') ? '5' : '4';
          await api.evaluarSolicitud({
            uniqueId: updated.id,
            rowIndex: updated._rowIndex,
            action: 'ASIGNAR',
            fk_ID_AnalistaAsignado: analistaId,
            operador: currentUserEmail
          });
        } else if (updated.estado === 'DETENIDO' && existing.estado !== 'DETENIDO') {
          await api.evaluarSolicitud({
            uniqueId: updated.id,
            rowIndex: updated._rowIndex,
            action: 'REVISAR',
            solicitudCorrecta: 'NO',
            comentario: updated.solicitudComentario || 'Solicitud detenida por no conformidad.',
            operador: currentUserEmail
          });
        } else if (updated.solicitudCorrecta && updated.solicitudCorrecta !== existing.solicitudCorrecta) {
          await api.evaluarSolicitud({
            uniqueId: updated.id,
            rowIndex: updated._rowIndex,
            action: 'REVISAR',
            solicitudCorrecta: updated.solicitudCorrecta,
            comentario: updated.solicitudComentario,
            operador: currentUserEmail
          });
        }
      }
      
      // 2) Analyst Revision opening (ASIGNADO -> EN_PROCESO)
      else if (currentRole === 'ANALISTA') {
        if (updated.estado === 'EN_PROCESO' && existing.estado === 'ASIGNADO') {
          await api.evaluarSolicitud({
            uniqueId: updated.id,
            rowIndex: updated._rowIndex,
            action: 'REVISAR',
            solicitudCorrecta: 'SI',
            comentario: 'Analista inicia la revisión del documento en la Unidad de Procesos.',
            operador: currentUserEmail
          });
        } else if (updated.comentariosAnalista !== existing.comentariosAnalista) {
          await api.publicarAnalista({
            uniqueId: updated.id,
            rowIndex: updated._rowIndex,
            comentariosAnalista: updated.comentariosAnalista,
            linkGestionDocumental: updated.linkGestionDocumental || '',
            linkUPS: updated.linkUPS || '',
            codigoDocumento: updated.codigoDocumento || 'MGC',
            versionDocumento: updated.versionDocumento || 'V01',
            fechaAutorizacion: updated.fechaAutorizacion || new Date().toISOString(),
            operador: currentUserEmail
          });
        }
      }

      // 3) Coordinate formal lock (PUBLICADO)
      if (updated.estado === 'PUBLICADO' && existing.estado !== 'PUBLICADO') {
        await api.cierreFormal({
          uniqueId: updated.id,
          rowIndex: updated._rowIndex,
          jdDocumento: updated.jdDocumento || 'Acuerdo de Junta Directiva N/A',
          dadaDeBaja: updated.dadaDeBaja || 'N/A',
          operador: currentUserEmail
        });
      }

      // Refresh from live sheet
      await loadData();
      
      if (selectedSolicitud && selectedSolicitud.id === updated.id) {
        setSelectedSolicitud(prev => prev ? { ...prev, ...updated } : null);
      }
    } catch (err: any) {
      console.error("API update state failure. Using local model.", err);
      alert(`Error de Conexión: No se pudo actualizar el estado en el servidor. Detalle: ${err.message || err}`);
      const index = solicitudes.findIndex(item => item.id === updated.id);
      if (index !== -1) {
        const updatedList = [...solicitudes];
        updatedList[index] = updated;
        updateSolicitudes(updatedList);
        if (selectedSolicitud && selectedSolicitud.id === updated.id) {
          setSelectedSolicitud(updated);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <LoginPage 
        onLoginSuccess={handleLoginSuccess} 
        defaultEmail="j.robertosanabria29@gmail.com" 
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#1A1C1E] flex flex-col font-sans transition-colors duration-300">
      
      {/* Top Banner Navigation */}
      <Header
        currentRole={currentRole}
        authorizedRole={authorizedRole}
        currentScreen={currentScreen}
        onChangeRole={handleRoleChange}
        onBack={handleBack}
        onOpenHelp={() => setShowHelpModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        currentUserEmail={currentUserEmail}
      />

      {/* Main Canvas Context */}
      <main className="flex-grow pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full transition-all">
        
        {/* VIEW 1: Landing selector */}
        {currentScreen === 'SELECTOR' && currentRole === 'GUEST' && (
          <RoleSelector
            authorizedRole={authorizedRole}
            onSelectRole={handleRoleSelect}
          />
        )}

        {/* VIEW 2: Dashboard SOLICITANTE */}
        {currentScreen === 'DASHBOARD' && currentRole === 'SOLICITANTE' && (
          <SolicitanteDashboard
            solicitudes={solicitudes}
            onSelectSolicitud={handleSelectSolicitud}
            onNewSolicitud={() => setCurrentScreen('FORM')}
          />
        )}

        {/* VIEW 3: Dashboard COORDINADORA */}
        {currentScreen === 'DASHBOARD' && currentRole === 'COORDINADORA' && (authorizedRole === 'COORDINADORA' || authorizedRole === 'ADMIN') && (
          <CoordinadoraDashboard
            solicitudes={solicitudes}
            onSelectSolicitud={handleSelectSolicitud}
            defaultSubTab={defaultTab as 'asignar' | 'revisar' || 'asignar'}
            onUpdateSolicitud={handleUpdateSolicitud}
          />
        )}

        {/* VIEW 4: Dashboard ANALISTA */}
        {currentScreen === 'DASHBOARD' && currentRole === 'ANALISTA' && (authorizedRole === 'ANALISTA' || authorizedRole === 'COORDINADORA' || authorizedRole === 'ADMIN') && (
          <AnalistaDashboard
            solicitudes={solicitudes}
            onSelectSolicitud={handleSelectSolicitud}
            onSaveNewDocument={handleSaveAnalistaPublication}
            defaultSubTab={defaultTab as 'estado' | 'finalizadas' | 'ingresar' || 'estado'}
          />
        )}

        {/* VIEW 5: Create Form (Client Solicitante Form with 3 step layout) */}
        {currentScreen === 'FORM' && currentRole === 'SOLICITANTE' && (
          <SolicitudForm
            currentRole="SOLICITANTE"
            currentUserProfile={currentUserProfile}
            onSave={handleSaveNewSolicitud}
            onCancel={() => {
              setCurrentScreen('DASHBOARD');
              setEditingSolicitud(null);
            }}
            initialSolicitud={editingSolicitud}
          />
        )}

        {/* VIEW 6: Detail auditing canvas */}
        {currentScreen === 'DETAIL' && selectedSolicitud && (
          <SolicitudDetail
            solicitud={selectedSolicitud}
            role={currentRole as 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA'}
            onBack={() => {
              setCurrentScreen('DASHBOARD');
              setEditingSolicitud(null);
            }}
            onUpdateSolicitud={handleUpdateSolicitud}
            onEditSolicitud={(soli) => {
              setEditingSolicitud(soli);
              setCurrentScreen('FORM');
            }}
          />
        )}

      </main>

      {/* Footer Branding Badge */}
      <footer className="bg-white border-t border-[#E1E7EE] py-6 text-center text-xs text-[#73777F] mt-auto select-none">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#003A96]" />
            <span>© 2026 Banco Integral. Portal Oficial de Unidad de Procesos.</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hover:text-[#003A96] cursor-pointer">Políticas de Control de Calidad</span>
            <span className="hover:text-[#003A96] cursor-pointer">Soporte Tecnológico</span>
          </div>
        </div>
      </footer>

      {/* HELP INSTRUCTIONAL MODAL OVERLAY */}
      {showHelpModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 flex flex-col gap-6 shadow-2xl relative border border-[#E1E7EE]">
            <button
              onClick={() => setShowHelpModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-6 h-6" />
            </button>

            <div>
              <h3 className="text-xl font-extrabold text-[#003A96] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#FF6B53]" />
                Guía de Flujos del Portal de Unidad de Procesos
              </h3>
              <p className="text-xs text-gray-500 mt-1 uppercase font-bold tracking-wider">
                Banco Integral - El Salvador
              </p>
            </div>

            <div className="flex flex-col gap-4 text-xs leading-relaxed text-gray-700 max-h-[380px] overflow-y-auto pr-2 custom-scrollbar">
              
              <div className="bg-[#003A96]/5 p-4 rounded-xl border-l-4 border-l-[#003A96]">
                <h4 className="font-bold text-gray-900 uppercase">Ciclo de vida bimodal de la documentación:</h4>
                <ol className="list-decimal list-inside mt-2 space-y-1.5 text-gray-600">
                  <li><strong>Solicitante:</strong> Crea solicitudes especificando clasificaciones dinámicas (Ej: Actualización Plan Anual o Apoyo a iniciativa).</li>
                  <li><strong>Coordinador:</strong> Evalúa si la solicitud es correcta, la califica y asigna un analista idóneo.</li>
                  <li><strong>Analista:</strong> Revisa el requerimiento, lo edita, sube los enlaces enriquecidos a los repositorios de documentos y cierra/publica de forma oficial.</li>
                </ol>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 uppercase border-b border-gray-100 pb-1 mb-2">Simulación de Estados:</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="border p-2.5 rounded-lg">
                     <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">PENDIENTE</span>
                     <p className="text-[11px] text-gray-500 mt-1.5">No tiene analista asignado, está en la bandeja de la Coordinadora.</p>
                  </div>
                  <div className="border p-2.5 rounded-lg">
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">EN REVISIÓN</span>
                    <p className="text-[11px] text-gray-500 mt-1.5">Un analista ya comenzó el control de formato correspondiente.</p>
                  </div>
                  <div className="border p-2.5 rounded-lg">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">FINALIZADO</span>
                    <p className="text-[11px] text-gray-500 mt-1.5">Aprobado y publicado exitosamente en el Repositorio Documental.</p>
                  </div>
                  <div className="border p-2.5 rounded-lg">
                    <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">DETENIDO</span>
                    <p className="text-[11px] text-gray-500 mt-1.5">Requiere sesiones del Analista con los usuarios para aclarar términos.</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl">
                <h4 className="font-bold text-gray-900 uppercase">¿Cómo probar la persistencia de datos?</h4>
                <p className="text-[#43474E] mt-1 text-[11px]">
                  Todos los flujos interactúan con el state de React y se autoguardan en el <strong>localStorage</strong> de su navegador actual. Pruebe a crear solicitudes, asignar analistas en el rol Coordinadora y cambiarlas de estado en el rol Analista. Permanecerán actualizadas.
                </p>
              </div>

            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowHelpModal(false)}
                className="bg-[#003A96] text-white hover:bg-[#002D75] px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md"
              >
                Comprendido, empezar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Info Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-[#1A1C1E]/50 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md border border-[#E1E7EE] overflow-hidden shadow-2xl relative">
            <button
              onClick={() => setShowProfileModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 bg-gray-50 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 flex flex-col items-center gap-4 text-center">
              <div className="w-16 h-16 rounded-full bg-[#003A96]/15 text-[#003A96] flex items-center justify-center font-bold text-2xl uppercase">
                {currentUserName.substring(0, 2)}
              </div>
              
              <div>
                <h4 className="text-lg font-bold text-[#1A1C1E]">
                  {currentUserName}
                </h4>
                <span className="text-xs text-gray-500">Operador Autorizado</span>
              </div>

              <div className="w-full flex flex-col gap-2 mt-2 text-xs text-left">
                <div className="border p-3 rounded-xl flex items-center gap-3">
                  <Bookmark className="w-4 h-4 text-[#FF6B53] shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-400 text-[10px] uppercase">Correo Institucional</span>
                    <span className="text-gray-800 font-semibold break-all">{currentUserEmail}</span>
                  </div>
                </div>

                <div className="border p-3 rounded-xl flex items-center gap-3">
                  <Building className="w-4 h-4 text-[#003A96] shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-400 text-[10px] uppercase">Organización</span>
                    <span className="text-gray-800 font-semibold">Unidad de Procesos, Banco Integral</span>
                  </div>
                </div>

                <div className="border p-3 rounded-xl flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-400 text-[10px] uppercase">Jurisdicción Autorizada</span>
                    <span className="text-gray-800 font-semibold">San Salvador, El Salvador</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2.5 w-full mt-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl py-2.5 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Cerrar Sesión
                </button>
                
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 bg-[#003A96] hover:bg-[#002D75] text-white rounded-xl py-2.5 text-xs font-bold transition-all shadow-md cursor-pointer"
                >
                  Ok, Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Selector Card directly displayed inside SELECTOR state */}
      {currentScreen !== 'SELECTOR' && currentRole !== 'GUEST' && authorizedRole !== 'SOLICITANTE' && (
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={handleBackToSelector}
            className="bg-[#003A96] hover:bg-[#002D75] text-white px-5 py-3 rounded-xl border border-white/10 shadow-lg text-xs font-bold flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
          >
            <Shield className="w-4 h-4" />
            Roles de Entrada
          </button>
        </div>
      )}

      {/* FULLSCREEN LOADING OVERLAY */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-[200] animate-fade-in">
          <div className="bg-white rounded-2xl p-6 shadow-2xl flex flex-col items-center gap-4 border border-[#E1E7EE]">
            <div className="w-12 h-12 border-4 border-[#003A96] border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <p className="text-sm font-bold text-[#003A96] uppercase tracking-wider">Procesando Solicitud</p>
              <p className="text-[10px] text-gray-500 mt-0.5">Conectando con servidores de Banco Integral...</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

