import { Solicitud, RequestState } from '../types';
import { getStoredSolicitudes, saveStoredSolicitudes } from '../data';

// Declare google global variable to prevent TypeScript errors in compilation
declare var google: any;

// Storage keys for local demo
const TOKEN_KEY = 'bi_google_token';
const USE_REAL_SHEETS_KEY = 'bi_use_real_sheets';
const SPREADSHEET_ID_KEY = 'bi_spreadsheet_id';
const DEFAULT_SPREADSHEET_ID = '1Nct8JjAjN7NZ6G5jFTJn6F8A0AzttcAWPZTdG2OJVpg';

let serverSheetsConfigured = false;
let serverSpreadsheetId = DEFAULT_SPREADSHEET_ID;

export async function checkServerConfig(): Promise<boolean> {
  // If running inside Google Apps Script, we skip Express endpoint checks
  if (typeof google !== 'undefined') {
    serverSheetsConfigured = true;
    return true;
  }
  
  try {
    const res = await fetch('/api/v1/config');
    if (res.ok) {
      const data = await res.json();
      serverSheetsConfigured = !!data.sheetsConfigured;
      serverSpreadsheetId = data.spreadsheetId || DEFAULT_SPREADSHEET_ID;
      if (serverSheetsConfigured) {
        localStorage.setItem(USE_REAL_SHEETS_KEY, 'true');
        return true;
      } else if (!getGoogleToken()) {
        localStorage.setItem(USE_REAL_SHEETS_KEY, 'false');
      }
    }
  } catch (e) {
    console.error('Error fetching server config:', e);
  }
  return false;
}

export function getGoogleToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setGoogleToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USE_REAL_SHEETS_KEY, 'true');
  } else {
    localStorage.removeItem(TOKEN_KEY);
    if (!serverSheetsConfigured) {
      localStorage.setItem(USE_REAL_SHEETS_KEY, 'false');
    }
  }
}

export function isUsingRealSheets(): boolean {
  if (typeof google !== 'undefined') return true;
  if (serverSheetsConfigured) return true;
  return localStorage.getItem(USE_REAL_SHEETS_KEY) === 'true';
}



export function isServerSheetsConfigured(): boolean {
  if (typeof google !== 'undefined') return true;
  return serverSheetsConfigured;
}

export function setUseRealSheets(val: boolean) {
  if (typeof google !== 'undefined' || serverSheetsConfigured) return; 
  localStorage.setItem(USE_REAL_SHEETS_KEY, val ? 'true' : 'false');
}

export function getSpreadsheetId(): string {
  if (typeof google !== 'undefined' || serverSheetsConfigured) return serverSpreadsheetId;
  return localStorage.getItem(SPREADSHEET_ID_KEY) || DEFAULT_SPREADSHEET_ID;
}

export function setSpreadsheetId(id: string) {
  if (typeof google !== 'undefined' || serverSheetsConfigured) return; 
  localStorage.setItem(SPREADSHEET_ID_KEY, id || DEFAULT_SPREADSHEET_ID);
}

export const api = {
  // Authentication & RBAC Check
  async verifyAuth(email: string, name: string): Promise<{
    id: string | number;
    name: string;
    email: string;
    role: string;
    areaId: number;
    area: string;
    gerencia: string;
  }> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .verifyAuthGAS();
      });
    }

    // 2. Local Demo verification fallback
    const mockUsers = [
      { id: 1, name: 'Roberto Sanabria', email: 'j.robertosanabria29@gmail.com', role: 'ADMIN', areaId: 1, area: 'UNIDAD DE PROCESOS', gerencia: 'GERENCIA DE TRANSFORMACION' },
      { id: 5, name: 'Charly Garcia', email: 'n.d.c.calculo3@gmail.com', role: 'COORDINADORA', areaId: 2, area: 'OPERACIONES', gerencia: 'GERENCIA DE OPERACIONES' },
      { id: 6, name: 'Luis Spinetta', email: 'tutoriasingenieria02@gmail.com', role: 'ANALISTA', areaId: 2, area: 'OPERACIONES', gerencia: 'GERENCIA DE OPERACIONES' },
      { id: 7, name: 'Fito Paez', email: 'j.robertosanabria28@gmail.com', role: 'SOLICITANTE', areaId: 4, area: 'COMUNICACIONES', gerencia: 'GERENCIA DE MERCADEO' }
    ];
    const match = mockUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (match) return match;
    
    // Auto-create guests as solicitante for flexible testing
    return {
      id: Math.floor(Math.random() * 1000) + 10,
      name,
      email,
      role: 'SOLICITANTE',
      areaId: 2,
      area: 'CANALES',
      gerencia: 'GERENCIA DE OPERACIONES'
    };
  },

  // Fetch all solicitudes
  async fetchSolicitudes(): Promise<Solicitud[]> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .fetchSolicitudesGAS();
      });
    }

    return getStoredSolicitudes();
  },

  // Create document request (Includes file upload mapping to Base64)
  async createSolicitud(payload: any, files: File[]): Promise<any> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      const filePromises = files.map(file => {
        return new Promise<{ originalname: string; mimeType: string; base64Data: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            const base64Data = result.split(',')[1] || '';
            resolve({
              originalname: file.name,
              mimeType: file.type,
              base64Data: base64Data
            });
          };
          reader.onerror = error => reject(error);
          reader.readAsDataURL(file);
        });
      });
      const base64Files = await Promise.all(filePromises);
      const gasPayload = {
        ...payload,
        files: base64Files
      };

      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .createSolicitudGAS(gasPayload);
      });
    }

    // 2. Demo local storage creation code
    const list = getStoredSolicitudes();
    const newId = `UP-${Math.floor(1000 + Math.random() * 9000)}`;
    const newUniqueId = `${newId}-1`;
    const newRecord: Solicitud = {
      id: newUniqueId,
      idNegocio: newId,
      solicitante: payload.solicitanteNombre || 'Roberto Sanabria',
      correoSolicitante: payload.correoSolicitante || 'j.robertosanabria29@gmail.com',
      gerencia: 'GERENCIA DE TRANSFORMACION',
      area: 'UNIDAD DE PROCESOS',
      clasificacion: payload.clasificacion || 'CREACIÓN DE NUEVO DOCUMENTO',
      detalle: payload.detalle || 'Detalle de soporte',
      nombreDocumento: payload.nombreDocumento || 'Nuevo Documento',
      nombreIniciativa: payload.nombreIniciativa || '',
      descripcionIniciativa: payload.descripcionIniciativa || '',
      tipoDocumento: payload.tipoDocumento || '06-MANUAL',
      versionDocumento: payload.versionDocumento || 'V01',
      codigoDocumento: payload.codigoDocumento || 'SOP',
      fechaCreacion: new Date().toISOString(),
      fechaModificacion: new Date().toISOString(),
      fechaAutorizacion: '',
      fechaPublicacion: '',
      estado: 'PENDIENTE',
      analistaAsignado: null,
      comentariosAnalista: '',
      solicitudCorrecta: '',
      solicitudComentario: '',
      linkGestionDocumental: payload.linkGestionDocumental || '',
      linkUPS: payload.linkUPS || '',
      comentariosAdicionales: payload.comentariosAdicionales || '',
      jdDocumento: 'N/A',
      dadaDeBaja: 'N/A',
      adjuntos: files.map(f => f.name),
      adjuntosDetallados: files.map((f, i) => ({ id: String(i + 1), name: f.name, link: '#' })),
      historial: [
        { id: '1', estado: 'PENDIENTE', comentario: 'Creación de solicitud original', operador: payload.solicitanteNombre || 'Solicitante', fecha: new Date().toISOString() }
      ]
    };



    saveStoredSolicitudes([newRecord, ...list]);
    return { success: true, id: newUniqueId, idNegocio: newId };
  },

  // Coordinate Assign or Evaluation (Coordinadora PATCH)
  async evaluarSolicitud(params: {
    uniqueId: string;
    rowIndex?: number;
    action: 'ASIGNAR' | 'REVISAR';
    fk_ID_AnalistaAsignado?: string | null;
    comentario?: string;
    operador: string;
    solicitudCorrecta?: 'SI' | 'NO' | '';
  }): Promise<any> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .evaluarSolicitudGAS(params);
      });
    }

    // 2. Local state fallback
    const list = getStoredSolicitudes();
    const idx = list.findIndex(s => s.id === params.uniqueId);
    if (idx !== -1) {
      const current = list[idx];
      let newState = current.estado;
      let incorrectFeedback = current.solicitudComentario;
      let okFeedback = current.solicitudCorrecta;
      let assigned = current.analistaAsignado;

      if (params.action === 'ASIGNAR') {
        newState = 'ASIGNADO';
        const names: Record<string, string> = { '4': 'Manuel Hernández', '5': 'Cindy Guzmán', '6': 'Ana Gómez' };
        assigned = names[String(params.fk_ID_AnalistaAsignado)] || 'Analista Asignado';
      } else if (params.action === 'REVISAR') {
        okFeedback = params.solicitudCorrecta || 'SI';
        incorrectFeedback = params.comentario || '';
        if (okFeedback === 'NO') {
          newState = 'DETENIDO';
        } else {
          newState = 'FINALIZADO';
        }
      }

      const updatedRecord: Solicitud = {
        ...current,
        estado: newState,
        analistaAsignado: assigned,
        solicitudCorrecta: okFeedback,
        solicitudComentario: incorrectFeedback,
        fechaModificacion: new Date().toISOString(),
        historial: [
          ...(current.historial || []),
          {
            id: String((current.historial || []).length + 1),
            estado: newState,
            comentario: params.action === 'ASIGNAR' ? 'Asignación de analista completada.' : `Dictamen coordinado: ${okFeedback}. Comentarios: ${incorrectFeedback}`,
            operador: params.operador,
            fecha: new Date().toISOString()
          }
        ] as any
      };
      


      list[idx] = updatedRecord;
      saveStoredSolicitudes(list);
    }
    return { success: true };
  },

  // Analyst documentation (Analista PATCH -> PUBLICACION_PENDIENTE)
  async publicarAnalista(params: {
    uniqueId: string;
    rowIndex?: number;
    comentariosAnalista: string;
    linkGestionDocumental: string;
    linkUPS: string;
    codigoDocumento: string;
    versionDocumento: string;
    fechaAutorizacion: string;
    operador: string;
  }): Promise<any> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .publicarAnalistaGAS(params);
      });
    }

    // 2. Local state fallback
    const list = getStoredSolicitudes();
    const idx = list.findIndex(s => s.id === params.uniqueId);
    if (idx !== -1) {
      const current = list[idx];
      const updatedRecord: Solicitud = {
        ...current,
        estado: 'PUBLICACION_PENDIENTE',
        comentariosAnalista: params.comentariosAnalista,
        linkGestionDocumental: params.linkGestionDocumental,
        linkUPS: params.linkUPS,
        codigoDocumento: params.codigoDocumento,
        versionDocumento: params.versionDocumento,
        fechaAutorizacion: params.fechaAutorizacion,
        fechaModificacion: new Date().toISOString(),
        historial: [
          ...(current.historial || []),
          {
            id: String((current.historial || []).length + 1),
            estado: 'PUBLICACION_PENDIENTE',
            comentario: 'Ficha técnica documentada por el analista en la matriz para revisión general.',
            operador: params.operador,
            fecha: new Date().toISOString()
          }
        ] as any
      };
      list[idx] = updatedRecord;
      saveStoredSolicitudes(list);
    }
    return { success: true };
  },

  // Coordinate Vouching & Lock (cierre-formal PATCH -> PUBLICADO)
  async cierreFormal(params: {
    uniqueId: string;
    rowIndex?: number;
    jdDocumento: string;
    dadaDeBaja: string;
    operador: string;
  }): Promise<any> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .cierreFormalGAS(params);
      });
    }

    // 2. Local state fallback
    const list = getStoredSolicitudes();
    const idx = list.findIndex(s => s.id === params.uniqueId);
    if (idx !== -1) {
      const current = list[idx];
      const updatedRecord = {
        ...current,
        estado: 'PUBLICADO' as RequestState,
        jdDocumento: params.jdDocumento,
        dadaDeBaja: params.dadaDeBaja,
        fechaPublicacion: new Date().toISOString(),
        fechaModificacion: new Date().toISOString(),
        historial: [
          ...(current.historial || []),
          {
            id: String((current.historial || []).length + 1),
            estado: 'PUBLICADO',
            comentario: `Cierre formal y pase oficial a producción. Acuerdo JD: ${params.jdDocumento}. Bajas asociadas: ${params.dadaDeBaja}`,
            operador: params.operador,
            fecha: new Date().toISOString()
          }
        ] as any
      };



      list[idx] = updatedRecord;
      saveStoredSolicitudes(list);
    }
    return { success: true };
  },

  // Solicitante Resubmission after REJECT (creates a NEW iteration UniqueID composed e.g. UP-XXXX-2)
  async corregirSolicitud(payload: any, files: File[] = []): Promise<any> {
    // 1. Google Workspace Production Environment (Serverless GAS)
    if (typeof google !== 'undefined') {
      const filePromises = files.map(file => {
        return new Promise<{ originalname: string; mimeType: string; base64Data: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            const base64Data = result.split(',')[1] || '';
            resolve({
              originalname: file.name,
              mimeType: file.type,
              base64Data: base64Data
            });
          };
          reader.onerror = error => reject(error);
          reader.readAsDataURL(file);
        });
      });
      const base64Files = await Promise.all(filePromises);
      const gasPayload = {
        ...payload,
        files: base64Files
      };
      return new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler((result: any) => resolve(result))
          .withFailureHandler((err: any) => reject(new Error(err.message || err)))
          .corregirSolicitudGAS(gasPayload);
      });
    }

    // 2. Local state fallback
    const list = getStoredSolicitudes();
    const idx = list.findIndex(s => s.id === payload.oldUniqueId);
    if (idx !== -1) {
      const prev = list[idx];
      const parts = payload.oldUniqueId.split('-');
      const iteration = parseInt(parts[parts.length - 1]) || 1;
      const nextIteration = iteration + 1;
      const nextUniqueId = `${payload.idNegocio}-${nextIteration}`;

      const correctedRecord: Solicitud = {
        ...prev,
        ...payload,
        id: nextUniqueId,
        estado: 'PENDIENTE',
        solicitudCorrecta: '',
        solicitudComentario: '',
        fechaModificacion: new Date().toISOString(),
        adjuntos: [...(prev.adjuntos || []), ...files.map(f => f.name)],
        adjuntosDetallados: [
          ...(prev.adjuntosDetallados || []),
          ...files.map((f, i) => ({ id: String((prev.adjuntosDetallados || []).length + i + 1), name: f.name, link: '#' }))
        ],
        historial: [
          ...(prev.historial || []),
          {
            id: String((prev.historial || []).length + 1),
            estado: 'PENDIENTE',
            comentario: `Solicitud corregida y reingresada bajo el ID de negocio ${payload.idNegocio} (Iteración ${nextIteration}). Notas: ${payload.comentariosAdicionales}`,
            operador: payload.solicitanteNombre,
            fecha: new Date().toISOString()
          }
        ] as any
      };



      const updatedList = list.filter(s => s.id !== payload.oldUniqueId);
      saveStoredSolicitudes([correctedRecord, ...updatedList]);
      return { success: true, newUniqueId: nextUniqueId };
    }
    return { success: false };
  },

  // Batch run migration for historical Power Apps records
  async migratePowerApps(): Promise<any> {
    if (typeof google !== 'undefined') {
      return { success: true, recordsMigratedCount: 0 };
    }
    return { success: true, recordsMigratedCount: 2 };
  },

  // Retrieve simulated notification logs
  async fetchNotifications(): Promise<any[]> {
    return [];
  }
};
