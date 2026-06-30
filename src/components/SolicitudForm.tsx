import React, { useState, useEffect, useRef } from 'react';
import { HelpCircle, Calendar, Upload, Save, RotateCcw, AlertCircle, FileText, Check, Info, Search, AlertTriangle } from 'lucide-react';
import { Solicitud, RequestState } from '../types';
import { GERENCIAS, AREAS, CLASIFICACIONES, TIPOS_DOCUMENTO } from '../data';

const getDetallesParaClasificacion = (clasif: string): string[] => {
  const normalized = (clasif || '')
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents
    .trim();

  if (normalized.includes('ACTUALIZACION DE DOCUMENTO') || normalized.includes('ACTUALIZACION DE PLAN ANUAL')) {
    return ['Envio a revision', 'Solicitud de documento editable'];
  }
  if (normalized.includes('APOYO A INICIATIVA')) {
    return ['Analisis de impacto', 'Participacion de recurso'];
  }
  if (normalized.includes('CREACION DE NUEVO DOCUMENTO')) {
    return ['Gestion de calidad', 'Participacion de recurso'];
  }
  if (normalized.includes('DOCUMENTOS PARA REGULADORES')) {
  return ['Solicitudes de documento'];
  }
  // Default fallback
  return [''];
};

interface SolicitudFormProps {
  currentRole: 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA';
  onSave: (solicitud: Partial<Solicitud>, realFiles?: File[]) => void;
  onCancel: () => void;
  isAnalistaInsert?: boolean; // If true, shows the publication preparation form (screenshot 7)
  solicitudes?: Solicitud[];
  initialSolicitud?: Solicitud | null;
  currentUserProfile?: any;
}

export default function SolicitudForm({
  currentRole,
  onSave,
  onCancel,
  isAnalistaInsert = false,
  solicitudes = [],
  initialSolicitud = null,
  currentUserProfile = null,
}: SolicitudFormProps) {
  // Common states
  const [gerencia, setGerencia] = useState(() => {
    if (initialSolicitud) return initialSolicitud.gerencia;
    if (currentUserProfile) return currentUserProfile.gerencia;
    return 'GERENCIA DE TRANSFORMACION';
  });
  const [area, setArea] = useState(() => {
    if (initialSolicitud) return initialSolicitud.area;
    if (currentUserProfile) return currentUserProfile.area;
    return 'UNIDAD DE PROCESOS';
  });
  const [clasificacion, setClasificacion] = useState(initialSolicitud ? initialSolicitud.clasificacion : 'CREACIÓN DE NUEVO DOCUMENTO');
  const [detalle, setDetalle] = useState(initialSolicitud ? initialSolicitud.detalle : 'Gestion de calidad');
  const [prioridad, setPrioridad] = useState<'BAJA' | 'MEDIA' | 'ALTA'>(() => {
    if (initialSolicitud && initialSolicitud.prioridad) {
      return initialSolicitud.prioridad;
    }
    return 'MEDIA';
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync details selection with classification
  useEffect(() => {
    const opts = getDetallesParaClasificacion(clasificacion);
    if (opts.length > 0 && !opts.includes(detalle)) {
      setDetalle(opts[0]);
    }
  }, [clasificacion]);

  // Sync gerencia and area when user profile loads asynchronously
  useEffect(() => {
    if (!initialSolicitud && currentUserProfile) {
      setGerencia(currentUserProfile.gerencia);
      setArea(currentUserProfile.area);
    }
  }, [currentUserProfile, initialSolicitud]);

  // Filter states for pending table
  const [fClasif, setFClasif] = useState('');
  const [fGerencia, setFGerencia] = useState('');
  const [fArea, setFArea] = useState('');
  const [fTipoDoc, setFTipoDoc] = useState('');
  const [fAnalista, setFAnalista] = useState('');
  const [fDetalle, setFDetalle] = useState('');
  const [fAntiguedad, setFAntiguedad] = useState('');
  
  // Solicitante specific states
  const [nombreDocumento, setNombreDocumento] = useState(() => {
    if (initialSolicitud && initialSolicitud.clasificacion !== 'APOYO A INICIATIVA') {
      return initialSolicitud.nombreDocumento;
    }
    return '';
  });
  const [nombreIniciativa, setNombreIniciativa] = useState(() => {
    if (initialSolicitud && initialSolicitud.clasificacion === 'APOYO A INICIATIVA') {
      return initialSolicitud.nombreDocumento || initialSolicitud.nombreIniciativa || '';
    }
    return '';
  });
  const [descripcionIniciativa, setDescripcionIniciativa] = useState(() => {
    if (initialSolicitud && initialSolicitud.clasificacion !== 'DOCUMENTOS PARA REGULADORES') {
      return initialSolicitud.descripcionIniciativa || '';
    }
    return '';
  });
  const [tipoDocumento, setTipoDocumento] = useState(initialSolicitud ? (initialSolicitud.tipoDocumento || '07-PROCEDIMIENTO') : '07-PROCEDIMIENTO');
  const [cargaráAdjuntos, setCargaráAdjuntos] = useState(initialSolicitud ? (initialSolicitud.adjuntos && initialSolicitud.adjuntos.length > 0 ? 'Si' : 'No') : 'Si');
  const [comentariosAdicionales, setComentariosAdicionales] = useState(initialSolicitud ? (initialSolicitud.comentariosAdicionales || '') : '');
  const [refReguladores, setRefReguladores] = useState(() => {
    if (initialSolicitud && initialSolicitud.clasificacion === 'DOCUMENTOS PARA REGULADORES') {
      const desc = initialSolicitud.descripcionIniciativa || '';
      if (desc.startsWith('Referencia Externa: ')) {
        return desc.replace('Referencia Externa: ', '');
      }
      return desc;
    }
    return '';
  });
  
  // Analista Publication states (Screenshot 7)
  const [refSoliId, setRefSoliId] = useState('');
  const [codigoDocumento, setCodigoDocumento] = useState('MGC');
  const [versionDocumento, setVersionDocumento] = useState('V02');
  const [fechaAutorizacion, setFechaAutorizacion] = useState('ma., 16 de jun. de 2026');
  const [fechaPublicacion, setFechaPublicacion] = useState('ju., 18 de jun. de 2026');
  const [jdDocumento, setJdDocumento] = useState('N/A');
  const [dadaDeBaja, setDadaDeBaja] = useState('N/A');
  const [linkGestion, setLinkGestion] = useState('');
  const [linkUPS, setLinkUPS] = useState('');
  const [comentarioAnalista, setComentarioAnalista] = useState('');

  const handlePrepare = (item: Solicitud) => {
    setRefSoliId(item.id);
    setNombreDocumento(item.nombreDocumento);
    setTipoDocumento(item.tipoDocumento || '06-MANUAL');
    setClasificacion(item.clasificacion);
    setDetalle(item.detalle);
    setGerencia(item.gerencia);
    setArea(item.area);
    if (item.codigoDocumento) setCodigoDocumento(item.codigoDocumento);
    if (item.versionDocumento) setVersionDocumento(item.versionDocumento);
  };

  // Automatically select the first pending request if none is selected
  useEffect(() => {
    if (isAnalistaInsert && solicitudes?.length > 0 && !refSoliId) {
      const pending = solicitudes.find(item => {
        if (item.estado !== 'FINALIZADO') return false;
        const norm = (item.clasificacion || '').toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
        return norm === 'ACTUALIZACION DE DOCUMENTO' || norm === 'ACTUALIZACION DE PLAN ANUAL' || norm === 'CREACION DE NUEVO DOCUMENTO';
      });
      if (pending) {
        handlePrepare(pending);
      }
    }
  }, [isAnalistaInsert, solicitudes, refSoliId]);

  // Filter pending finalizados list
  const filteredPending = (solicitudes || []).filter(item => {
    if (item.estado !== 'FINALIZADO') return false;
    const norm = (item.clasificacion || '').toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const isAllowed = norm === 'ACTUALIZACION DE DOCUMENTO' || norm === 'ACTUALIZACION DE PLAN ANUAL' || norm === 'CREACION DE NUEVO DOCUMENTO';
    if (!isAllowed) return false;

    if (fClasif && item.clasificacion !== fClasif) return false;
    if (fGerencia && !item.gerencia.toLowerCase().includes(fGerencia.toLowerCase())) return false;
    if (fArea && item.area !== fArea) return false;
    if (fTipoDoc && item.tipoDocumento !== fTipoDoc) return false;
    if (fAnalista && item.analistaAsignado !== fAnalista) return false;
    if (fDetalle && !item.detalle.toLowerCase().includes(fDetalle.toLowerCase())) return false;
    if (fAntiguedad && fAntiguedad !== 'Cualquiera') {
      if (fAntiguedad === 'Recientes') {
        const year = new Date().getFullYear().toString();
        if (!item.fechaCreacion.includes(year)) return false;
      } else if (fAntiguedad === '> 30 días') {
        const year = new Date().getFullYear().toString();
        if (item.fechaCreacion.includes(year)) return false;
      }
    }
    return true;
  });
  
  // File attachments state
  const [files, setFiles] = useState<string[]>(initialSolicitud ? (initialSolicitud.adjuntos || []) : []);
  const [realFiles, setRealFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  // Generate automatically Cod_Nom_Ver_Documento
  const [codNomVer, setCodNomVer] = useState('');
  useEffect(() => {
    const formatted = `${codigoDocumento} ${nombreDocumento.toUpperCase()} ${versionDocumento}`;
    setCodNomVer(formatted);
  }, [codigoDocumento, nombreDocumento, versionDocumento]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const fileList = Array.from(e.dataTransfer.files) as File[];
      const names = fileList.map(f => f.name);
      setFiles(prev => [...prev, ...names]);
      setRealFiles(prev => [...prev, ...fileList]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileList = Array.from(e.target.files) as File[];
      const names = fileList.map(f => f.name);
      setFiles(prev => [...prev, ...names]);
      setRealFiles(prev => [...prev, ...fileList]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearFields = () => {
    setNombreDocumento('');
    setNombreIniciativa('');
    setDescripcionIniciativa('');
    setComentariosAdicionales('');
    setRefReguladores('');
    setFiles([]);
    
    // Analista values
    setCodigoDocumento('MGC');
    setVersionDocumento('V02');
    setLinkGestion('');
    setLinkUPS('');
    setComentarioAnalista('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Guard safety
    if (!isAnalistaInsert) {
      if (clasificacion === 'APOYO A INICIATIVA') {
        if (!nombreIniciativa) {
          alert('Por favor ingrese el nombre de su iniciativa.');
          return;
        }
      } else if (clasificacion === 'DOCUMENTOS PARA REGULADORES') {
        if (!refReguladores) {
          alert('Por favor ingrese la Referencia de Solicitud Externa.');
          return;
        }
      } else {
        if (!nombreDocumento) {
          alert('Por favor ingrese el nombre del documento.');
          return;
        }
      }
    }
    if (isAnalistaInsert && !refSoliId) {
      alert('Por favor seleccione una solicitud técnica de la tabla superior.');
      return;
    }

    const todayStr = new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    const docName = isAnalistaInsert 
      ? nombreDocumento 
      : (clasificacion === 'APOYO A INICIATIVA' ? nombreIniciativa : nombreDocumento);

    const payload: Partial<Solicitud> = {
      id: isAnalistaInsert ? refSoliId : undefined,
      prioridad: prioridad,
      nombreDocumento: docName,
      nombreIniciativa: nombreIniciativa,
      descripcionIniciativa: descripcionIniciativa || (clasificacion === 'DOCUMENTOS PARA REGULADORES' ? `Referencia Externa: ${refReguladores}` : undefined),
      gerencia: gerencia,
      area: area,
      clasificacion: clasificacion,
      detalle: detalle,
      tipoDocumento: tipoDocumento,
      versionDocumento: versionDocumento,
      codigoDocumento: codigoDocumento,
      comentariosAdicionales: comentariosAdicionales,
      adjuntos: files.length > 0 ? files : ['Documentos_Genericos.pdf'],
      fechaModificacion: todayStr,
      estado: isAnalistaInsert ? 'PUBLICACION_PENDIENTE' : 'PENDIENTE',
    };

    if (isAnalistaInsert) {
      payload.fechaAutorizacion = fechaAutorizacion;
      payload.fechaPublicacion = fechaPublicacion;
      payload.linkGestionDocumental = linkGestion || 'https://docshare.bancointegral.internal/published/' + refSoliId;
      payload.linkUPS = linkUPS || 'https://ups-portal.internal/view/' + refSoliId;
      payload.comentariosAnalista = comentarioAnalista;
    }

    onSave(payload, realFiles);
  };

  return (
    <div className="w-full max-w-6xl mx-auto py-6 px-4 animate-fade-in pb-20">
      
      {/* Title & Badge */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#003A96] tracking-tight">
            {initialSolicitud 
              ? "Corrección de Solicitud Detenida - Asistente de Procesos"
              : (isAnalistaInsert ? "Ingreso de Solicitud Interna - Analista Documental" : "Ingreso de Solicitud Interna - Asistente de Procesos")}
          </h1>
          <p className="text-[#43474E] text-sm mt-1 sm:text-base">
            {initialSolicitud
              ? "Edite los campos necesarios para subsanar las observaciones del revisor y reenviar la solicitud."
              : (isAnalistaInsert 
                ? "Prepare y registre formalmente los datos de publicación del documento en los repositorios." 
                : "Complete el formulario en pasos según su requerimiento de soporte para ser asignado por Coordinación.")
            }
          </p>
        </div>
        <button
          onClick={onCancel}
          className="text-xs font-bold text-[#003A96] hover:underline flex items-center gap-1 bg-white border border-[#c4c6d4] px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-all shadow-sm"
        >
          <RotateCcw className="w-4 h-4" />
          Volver al Listado
        </button>
      </div>

      {isAnalistaInsert && (
        <div className="bg-white rounded-2xl border border-[#E1E7EE] overflow-hidden shadow-sm p-6 mb-8">
          <div className="bg-[#003A96]/5 -mx-6 -mt-6 px-6 py-4 border-b border-[#E1E7EE] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-[#003A96] text-white flex items-center justify-center font-bold text-sm">1.</span>
              <h2 className="text-md font-bold text-[#003A96]">Seleccione una Solicitud Técnica en Estado: FINALIZADO</h2>
            </div>
            <span className="text-xs bg-emerald-100 text-[#003A96] px-3 py-1 rounded-full font-bold">
              Bandeja de Publicación
            </span>
          </div>

          {/* Filters section - 2-row layout replicating Historial de Documentos Publicados */}
          <div className="flex flex-col gap-4 mt-6 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Clasificación</label>
                <select
                  value={fClasif}
                  onChange={(e) => setFClasif(e.target.value)}
                  className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold"
                >
                  <option value="">Todas</option>
                  {CLASIFICACIONES.map((c, i) => (
                    <option key={i} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Gerencia</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Buscar gerencia..."
                    value={fGerencia}
                    onChange={(e) => setFGerencia(e.target.value)}
                    className="w-full bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 pr-8 text-xs focus:border-[#003A96] outline-none"
                  />
                  <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Área</label>
                <select
                  value={fArea}
                  onChange={(e) => setFArea(e.target.value)}
                  className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold"
                >
                  <option value="">Todas</option>
                  {AREAS.map((a, i) => (
                    <option key={i} value={a}>{a}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setFClasif('');
                    setFGerencia('');
                    setFArea('');
                    setFDetalle('');
                    setFTipoDoc('');
                    setFAnalista('');
                    setFAntiguedad('');
                  }}
                  className="bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-750 font-bold py-2.5 px-3 rounded-lg text-xs"
                >
                  Limpiar Filtros
                </button>
              </div>

            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Detalle</label>
                <input
                  type="text"
                  placeholder="Buscar detalle..."
                  value={fDetalle}
                  onChange={(e) => setFDetalle(e.target.value)}
                  className="w-full bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Tipo Doc</label>
                <select
                  value={fTipoDoc}
                  onChange={(e) => setFTipoDoc(e.target.value)}
                  className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold"
                >
                  <option value="">Todos</option>
                  {TIPOS_DOCUMENTO.map((t, i) => (
                    <option key={i} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Analista</label>
                <select
                  value={fAnalista}
                  onChange={(e) => setFAnalista(e.target.value)}
                  className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold"
                >
                  <option value="">Todos</option>
                  <option value="Daniel Murillo">Daniel Murillo</option>
                  <option value="Cindy Guzman">Cindy Guzman</option>
                  <option value="Blanca Trabanino">Blanca Trabanino</option>
                  <option value="Elena Rodríguez">Elena Rodríguez</option>
                  <option value="Carlos Martínez">Carlos Martínez</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase">Antigüedad</label>
                <select
                  value={fAntiguedad}
                  onChange={(e) => setFAntiguedad(e.target.value)}
                  className="bg-[#f3f3fb] border border-gray-300 rounded-lg p-2.5 text-xs focus:border-[#003A96] outline-none font-semibold"
                >
                  <option value="Cualquiera">Cualquiera</option>
                  <option value="Recientes">Recientes</option>
                  <option value="> 30 días">&gt; 30 días</option>
                </select>
              </div>

            </div>
          </div>

          {/* Request list table */}
          <div className="overflow-x-auto border border-[#E1E7EE] rounded-xl overflow-hidden mt-4">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#003A96] text-white text-xs">
                <tr>
                  <th className="px-4 py-3 font-semibold uppercase">ID Ref</th>
                  <th className="px-5 py-3 font-semibold uppercase">Nombre del Documento</th>
                  <th className="px-4 py-3 font-semibold uppercase">Tipo Doc</th>
                  <th className="px-4 py-3 font-semibold uppercase">Clasificación / Detalle</th>
                  <th className="px-4 py-3 font-semibold uppercase">Origen</th>
                  <th className="px-4 py-3 font-semibold uppercase text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E1E7EE] text-xs">
                {filteredPending.length > 0 ? (
                  filteredPending.map((item, idx) => (
                    <tr key={idx} className={`hover:bg-[#f3f3fb]/60 transition-colors ${refSoliId === item.id ? 'bg-emerald-50/70 border-l-4 border-emerald-500' : ''}`}>
                      <td className="px-4 py-3 font-bold text-[#003A96]">{item.id}</td>
                      <td className="px-5 py-3 font-bold text-gray-800">{item.nombreDocumento}</td>
                      <td className="px-4 py-3 text-gray-600">{item.tipoDocumento}</td>
                      <td className="px-4 py-3 text-gray-600">
                        <span className="bg-gray-100 px-2.5 py-1 rounded font-bold text-[10px] uppercase block w-max border border-gray-200">
                          {item.clasificacion}
                        </span>
                        <span className="text-[10px] text-gray-400 block mt-1">{item.detalle}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">
                        <div className="font-bold text-gray-800">{item.gerencia.replace('GERENCIA DE ', '')}</div>
                        <div className="text-[10px] text-gray-500">{item.area}</div>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {refSoliId === item.id ? (
                          <span className="inline-block bg-teal-100 text-teal-800 text-[10px] font-extrabold px-3 py-1 rounded-full border border-teal-300">
                            ✍️ PREPARANDO WORKFLOW
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePrepare(item)}
                            className="bg-[#003A96] hover:bg-[#002D75] text-white text-[11px] font-bold py-1.5 px-3 rounded-lg transition-colors shadow-sm"
                          >
                            Preparar publicación
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400 font-medium">
                      No se encontraron solicitudes con estado FINALIZADO listas para preparar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="flex flex-col gap-8">
        <input
          type="file"
          ref={fileInputRef}
          multiple
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
        
        {/* Observaciones de la Coordinadora */}
        {initialSolicitud && initialSolicitud.solicitudComentario && (
          <div className="bg-rose-50 border border-rose-200 p-5 rounded-2xl flex flex-col gap-2">
            <h4 className="text-xs font-bold text-rose-950 uppercase tracking-widest flex items-center gap-1.5 font-sans">
              <AlertCircle className="w-5 h-5 text-rose-600 animate-bounce" />
              Observaciones de Control de Calidad que Detuvieron la Solicitud
            </h4>
            <p className="text-sm text-gray-800 leading-relaxed font-semibold bg-white border border-rose-100 p-4 rounded-xl">
              "{initialSolicitud.solicitudComentario}"
            </p>
            <p className="text-xs text-rose-800 italic mt-1 font-medium">
              Por favor, realice los ajustes solicitados abajo y dé clic en "Reenviar Solicitud Corregida" para que sea revisada nuevamente por la Coordinadora.
            </p>
          </div>
        )}
        
        {/* Step 1: Selección de Solicitud */}
        {!isAnalistaInsert && (
          <div className="bg-white rounded-xl border border-[#E1E7EE] overflow-hidden shadow-sm">
            <div className="bg-[#003A96]/5 px-6 py-4 border-b border-[#E1E7EE] flex items-center gap-3">
              <span className="w-7 h-7 rounded-full bg-[#003A96] text-white flex items-center justify-center font-bold text-sm">1</span>
              <h2 className="text-md font-bold text-[#003A96]">Selección de Solicitud (Origen & Clasificación)</h2>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* Gerencia Solicitante (No editable) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide">
                  Gerencia Solicitante
                </label>
                <div className="w-full bg-[#f3f4f6] text-[#4b5563] border border-[#d1d5db] rounded-lg p-3 text-sm font-medium font-sans cursor-not-allowed select-none">
                  {gerencia}
                </div>
              </div>

              {/* Área Solicitante (No editable) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide">
                  Área Solicitante
                </label>
                <div className="w-full bg-[#f3f4f6] text-[#4b5563] border border-[#d1d5db] rounded-lg p-3 text-sm font-medium font-sans cursor-not-allowed select-none">
                  {area}
                </div>
              </div>

              {/* Clasificación */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide flex items-center gap-1">
                  * Clasificación de Solicitud
                  <Info className="w-3.5 h-3.5 text-[#73777F] cursor-help" title="Determina el flujo dinámico del formulario" />
                </label>
                <select
                  value={clasificacion}
                  onChange={(e) => setClasificacion(e.target.value)}
                  className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none font-medium"
                >
                  {CLASIFICACIONES.map((c, idx) => (
                    <option key={idx} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Detalle */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide">
                  Detalle Específico
                </label>
                <select
                  value={detalle}
                  onChange={(e) => setDetalle(e.target.value)}
                  className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                >
                  {getDetallesParaClasificacion(clasificacion).map((opt, idx) => (
                    <option key={idx} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>

              {/* Prioridad Mandatoria (V2 Spec) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide flex items-center gap-1">
                  * Prioridad de la Solicitud
                </label>
                <select
                  value={prioridad}
                  onChange={(e) => setPrioridad(e.target.value as any)}
                  className="w-full bg-white border border-[#003A96] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none font-bold text-[#003A96]"
                >
                  <option value="BAJA">BAJA (Seguimiento ordinario)</option>
                  <option value="MEDIA">MEDIA (Urgencia operacional general)</option>
                  <option value="ALTA">ALTA (Alta criticidad - Urgencia financiera)</option>
                </select>
              </div>

            </div>
          </div>
        )}

        {/* Step 2: Complete los Campos (Bento Grid) */}
        {!isAnalistaInsert && (
          <div className="bg-white rounded-xl border border-[#E1E7EE] overflow-hidden shadow-sm">
            <div className="bg-[#003A96]/5 px-6 py-4 border-b border-[#E1E7EE] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-[#003A96] text-white flex items-center justify-center font-bold text-sm">2</span>
                <h2 className="text-md font-bold text-[#003A96]">
                  Complete los Campos <span className="text-[#73777F] font-normal text-xs">({clasificacion})</span>
                </h2>
              </div>
              <span className="text-xs bg-[#003A96]/10 text-[#003A96] px-3 py-1 rounded-full font-semibold">
                Variación de Estado Dinámica
              </span>
            </div>

            <div className="p-6">
              
              {/* Form Option A: Documentos (Creación / Actualización) */}
              {(clasificacion === 'CREACIÓN DE NUEVO DOCUMENTO' || clasificacion === 'ACTUALIZACIÓN DE PLAN ANUAL' || clasificacion === 'ACTUALIZACIÓN DE DOCUMENTO') && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * Nombre del Documento que requiere o enviará a revisión
                    </label>
                    <input
                      type="text"
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                      placeholder="Ej: MFO7001 PROCEDIMIENTO PARA ARQUEO DE BOVEDAS"
                      value={nombreDocumento}
                      onChange={(e) => setNombreDocumento(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * Tipo de documento
                    </label>
                    <select
                      value={tipoDocumento}
                      onChange={(e) => setTipoDocumento(e.target.value)}
                      className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                    >
                      {TIPOS_DOCUMENTO.map((t, idx) => (
                        <option key={idx} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * ¿Cargará archivos adjuntos?
                    </label>
                    <select
                      value={cargaráAdjuntos}
                      onChange={(e) => setCargaráAdjuntos(e.target.value)}
                      className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                    >
                      <option value="Si">Sí, cargaré editable o soporte bancario</option>
                      <option value="No">No, solo requerimiento textual</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      Información o Comentarios adicionales para Unidad de Procesos
                    </label>
                    <textarea
                      rows={3}
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none resize-none"
                      placeholder="Ingrese los comentarios adicionales o justificación de negocio..."
                      value={comentariosAdicionales}
                      onChange={(e) => setComentariosAdicionales(e.target.value)}
                    />
                  </div>

                </div>
              )}

              {/* Form Option B: Apoyo a iniciativa */}
              {clasificacion === 'APOYO A INICIATIVA' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * Nombre de su Iniciativa Institucional
                    </label>
                    <input
                      type="text"
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                      placeholder="Ej: Transformación Digital Omnicanal Q3"
                      value={nombreIniciativa}
                      onChange={(e) => setNombreIniciativa(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * Descripción detallada del alcance de la iniciativa
                    </label>
                    <textarea
                      rows={4}
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none resize-none"
                      placeholder="Describa la iniciativa y los impactos esperados..."
                      value={descripcionIniciativa}
                      onChange={(e) => setDescripcionIniciativa(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      Comentarios Adicionales
                    </label>
                    <textarea
                      rows={2}
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none resize-none"
                      placeholder="Comentarios adicionales"
                      value={comentariosAdicionales}
                      onChange={(e) => setComentariosAdicionales(e.target.value)}
                    />
                  </div>

                </div>
              )}

              {/* Form Option C: Reguladores */}
              {clasificacion === 'DOCUMENTOS PARA REGULADORES' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      * Referencia de Solicitud Externa (Ej: OF-1234)
                    </label>
                    <input
                      type="text"
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                      placeholder="OF-CR-2026-09"
                      value={refReguladores}
                      onChange={(e) => setRefReguladores(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      Nombre o Ley Reguladora Asociada
                    </label>
                    <input
                      type="text"
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none"
                      placeholder="Normativa Banco Central de Reserva El Salvador"
                      value={nombreDocumento}
                      onChange={(e) => setNombreDocumento(e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                      Justificación / Explicación del requerimiento regulatorio
                    </label>
                    <textarea
                      rows={3}
                      className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1 focus:ring-[#003A96] outline-none resize-none"
                      placeholder="Detalle reglamentos específicos..."
                      value={comentariosAdicionales}
                      onChange={(e) => setComentariosAdicionales(e.target.value)}
                    />
                  </div>

                </div>
              )}

              {/* Attachments Section */}
              {cargaráAdjuntos === 'Si' && (
                <div className="mt-8 flex flex-col gap-2">
                  <label className="text-xs font-bold text-[#1A1C1E] uppercase tracking-wide">
                    Documento Editable o Anexos de Soporte
                  </label>
                  
                  <div
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={triggerFileInput}
                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all cursor-pointer bg-white ${
                      dragActive ? 'border-[#003A96] bg-[#003A96]/5' : 'border-[#c4c6d4] hover:bg-[#F4F7FA]'
                    }`}
                  >
                    <Upload className="w-10 h-10 text-[#003A96] mb-3" />
                    <p className="text-sm font-semibold text-[#003A96]">
                      Arrastre archivos aquí o haga clic para simular subida
                    </p>
                    <p className="text-xs text-[#73777F] mt-1">
                      PDF, DOCX, XLSX o ZIP (Máximo 10MB)
                    </p>
                  </div>

                  {/* List of uploaded files */}
                  {files.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 animate-fade-in">
                      {files.map((fileName, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-[#E1E7EE] border border-[#c4c6d4] px-3 py-1.5 rounded-lg text-xs text-[#1A1C1E]">
                          <FileText className="w-4 h-4 text-[#003A96]" />
                          <span>{fileName}</span>
                          <span className="text-[10px] text-emerald-600 font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-200">
                            Listo
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        )}

        {/* Form Option D: Analista Publication Form Fields (Screenshot 7) */}
        {isAnalistaInsert && (
          <div className="bg-white rounded-xl border border-[#E1E7EE] overflow-hidden shadow-sm p-6 flex flex-col gap-6">
            <div className="border-b border-[#E1E7EE] pb-4 flex items-center justify-between">
              <h3 className="font-bold text-md text-[#003A96] flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-[#003A96] text-white flex items-center justify-center font-bold text-sm">2.</span>
                Matriz de Datos para Publicación en Repositorio
              </h3>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full font-bold">
                Cierre Técnico por Analista
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase flex items-center gap-1">
                  <span className="text-red-500">*</span> ID_Referencia_SoliUP
                </label>
                <input
                  type="text"
                  className="w-full bg-gray-100 text-gray-700 border border-[#c4c6d4] rounded-lg p-3 text-sm cursor-not-allowed"
                  value={refSoliId}
                  readOnly
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase flex items-center gap-1">
                  <span className="text-red-500">*</span> Tipo de Documento
                </label>
                <select
                  value={tipoDocumento}
                  onChange={(e) => setTipoDocumento(e.target.value)}
                  className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] focus:ring-1"
                >
                  {TIPOS_DOCUMENTO.map((t, idx) => (
                    <option key={idx} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  <span className="text-red-500">*</span> Código Documento (Categoría)
                </label>
                <input
                  type="text"
                  className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                  value={codigoDocumento}
                  onChange={(e) => setCodigoDocumento(e.target.value)}
                  placeholder="Ej: MGC"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  <span className="text-red-500">*</span> Nombre de Documento Oficial
                </label>
                <input
                  type="text"
                  className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                  value={nombreDocumento}
                  onChange={(e) => setNombreDocumento(e.target.value)}
                  placeholder="Ej: Manual de operaciones de credito corporativo"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  <span className="text-red-500">*</span> Versión Documento
                </label>
                <select
                  value={versionDocumento}
                  onChange={(e) => setVersionDocumento(e.target.value)}
                  className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                >
                  <option value="V01">V01</option>
                  <option value="V02">V02</option>
                  <option value="V03">V03</option>
                  <option value="V04">V04</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  Código Nomenclatura Generado
                </label>
                <div className="bg-gray-100 border border-gray-300 rounded-lg p-3 text-xs font-mono text-[#003A96] leading-relaxed">
                  {codNomVer}
                  <span className="block text-[10px] text-gray-500 mt-1 uppercase italic">
                    Generado dinámicamente de acuerdo a políticas de calidad internamente
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#003A96]" />
                  <span className="text-red-500">*</span> Fecha de Autorización
                </label>
                <input
                  type="text"
                  className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                  value={fechaAutorizacion}
                  onChange={(e) => setFechaAutorizacion(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#003A96]" />
                  <span className="text-red-500">*</span> Fecha de Publicación
                </label>
                <input
                  type="text"
                  className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                  value={fechaPublicacion}
                  onChange={(e) => setFechaPublicacion(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  JD_Documento (Aprobación Comité)
                </label>
                <input
                  type="text"
                  className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                  value={jdDocumento}
                  onChange={(e) => setJdDocumento(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#101010] uppercase">
                  ¿Dar de baja versión anterior?
                </label>
                <select
                  value={dadaDeBaja}
                  onChange={(e) => setDadaDeBaja(e.target.value)}
                  className="w-full bg-white border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96]"
                >
                  <option value="N/A">N/A</option>
                  <option value="Si">Sí, dar de baja versión antigua</option>
                  <option value="No">No, coexisten ambos documentos</option>
                </select>
              </div>

            </div>

            {/* Rich text mock editors */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-4">
              
              <div className="flex flex-col border border-[#003A96] rounded-lg overflow-hidden">
                <div className="bg-[#80E5FF] px-4 py-2 border-b border-[#003A96] flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                    * Link de Gestión Documental (Editable)
                  </label>
                </div>
                <div className="bg-white p-2">
                  <div className="flex items-center gap-1 border-b border-gray-200 pb-1 mb-2 text-xs text-gray-500">
                    <span className="font-bold cursor-pointer hover:bg-gray-100 p-1 rounded">B</span>
                    <span className="italic cursor-pointer hover:bg-gray-100 p-1 rounded">I</span>
                    <span className="underline cursor-pointer hover:bg-gray-100 p-1 rounded">U</span>
                    <span className="ml-2 font-mono text-[10px] text-gray-400">formato enriquecido</span>
                  </div>
                  <input
                    type="text"
                    className="w-full border-none focus:ring-0 text-sm font-mono p-1 text-[#003A96]"
                    value={linkGestion}
                    onChange={(e) => setLinkGestion(e.target.value)}
                    placeholder="https://docshare.bancointegral.internal/req/04/docs"
                  />
                </div>
              </div>

              <div className="flex flex-col border border-[#003A96] rounded-lg overflow-hidden">
                <div className="bg-[#AEE15C] px-4 py-2 border-b border-[#003A96] flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1A1C1E] uppercase">
                    * Link UPS (Unidad de Procesos Workflow)
                  </label>
                </div>
                <div className="bg-white p-2">
                  <div className="flex items-center gap-1 border-b border-gray-200 pb-1 mb-2 text-xs text-gray-500">
                    <span className="font-bold cursor-pointer hover:bg-gray-100 p-1 rounded">B</span>
                    <span className="italic cursor-pointer hover:bg-gray-100 p-1 rounded">I</span>
                    <span className="underline cursor-pointer hover:bg-gray-100 p-1 rounded">U</span>
                    <span className="ml-2 font-mono text-[10px] text-gray-400">formato enriquecido</span>
                  </div>
                  <input
                    type="text"
                    className="w-full border-none focus:ring-0 text-sm font-mono p-1 text-[#003A96]"
                    value={linkUPS}
                    onChange={(e) => setLinkUPS(e.target.value)}
                    placeholder="https://ups-portal.internal/workflow/view/04"
                  />
                </div>
              </div>

            </div>

            <div className="flex flex-col gap-1.5 mt-2">
              <label className="text-xs font-bold text-gray-700 uppercase">
                Comentarios de Certificación del Analista
              </label>
              <textarea
                rows={3}
                className="w-full border border-[#73777F] rounded-lg p-3 text-sm focus:border-[#003A96] outline-none"
                placeholder="Ingrese notas explicativas sobre la publicación oficial del documento..."
                value={comentarioAnalista}
                onChange={(e) => setComentarioAnalista(e.target.value)}
              />
            </div>

            <div className="mt-4 p-4 bg-[#003A96]/5 border border-[#003A96]/25 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Upload className="w-6 h-6 text-[#003A96]" />
                <div>
                  <h4 className="text-xs font-bold text-[#003A96] uppercase">Simular carga de soportes finales</h4>
                  <p className="text-xs text-gray-500">Certifique que cargó el archivo definitivo de la solicitud.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={triggerFileInput}
                className="text-xs bg-[#003A96] text-white px-4 py-2 rounded-lg font-bold hover:bg-[#002D75]"
              >
                Adjuntar archivo
              </button>
            </div>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 animate-fade-in">
                {files.map((name, i) => (
                  <div key={i} className="bg-emerald-50 border border-emerald-300 rounded px-2.5 py-1 text-xs text-emerald-800 flex items-center gap-1.5 font-medium">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    {name}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Global form actions (Fixed Footer or Bottom section) */}
        <div className="border-t border-[#E1E7EE] pt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={clearFields}
            className="flex items-center gap-2 px-5 py-3 border border-[#73777F] rounded-xl text-sm font-semibold text-[#43474E] hover:bg-gray-100 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Limpiar Campos
          </button>
          
          <button
            type="submit"
            className="flex items-center gap-2 px-6 py-3 bg-[#003A96] text-white rounded-xl text-sm font-semibold hover:bg-[#002D75] transition-all shadow-md"
          >
            <Save className="w-4 h-4" />
            {initialSolicitud 
              ? "Reenviar Solicitud Corregida" 
              : (isAnalistaInsert ? "Guardar y Registrar Publicación" : "Guardar Solicitud Interna")}
          </button>
        </div>

      </form>
    </div>
  );
}
