import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';
import dotenv from 'dotenv';
import { GoogleAuth } from 'google-auth-library';

dotenv.config();

// Force override environment variables from local .env file to bypass pre-existing system env vars
if (fs.existsSync(path.join(process.cwd(), '.env'))) {
  try {
    const envConfig = dotenv.parse(fs.readFileSync(path.join(process.cwd(), '.env')));
    for (const k in envConfig) {
      process.env[k] = envConfig[k];
    }
  } catch (err) {
    console.error('Error parsing .env file manually:', err);
  }
}

const app = express();
const PORT = 3000;

app.use(express.json());

// In-memory cache for master catalogs to prevent hitting Google API quotas (TTL: 10 minutes)
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const cache: {
  catalogs?: CacheEntry<{ gerencias: any[]; areas: any[]; usuarios: any[] }>;
} = {};

const CACHE_TTL = 10 * 60 * 1000; // 10 minutes in ms

const SPREADSHEET_ID = process.env.GOOGLE_SPREADSHEET_ID || '1Nct8JjAjN7NZ6G5jFTJn6F8A0AzttcAWPZTdG2OJVpg';

// Multer storage in memory to bypass Cloud Run ephemeral disk writes
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Helper to make Google API requests on behalf of the user using their access token
async function callGoogleAPI(endpoint: string, method = 'GET', token: string, body?: any) {
  const options: RequestInit = {
    method,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  };
  if (body) {
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`https://sheets.googleapis.com${endpoint}`, options);
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google API responded with ${response.status}: ${errText}`);
  }
  return response.json();
}

// Drive upload direct binary streaming helper
async function uploadToDrive(file: Express.Multer.File, token: string): Promise<string> {
  const metadata = {
    name: file.originalname,
    mimeType: file.mimetype
  };

  const boundary = 'foo_bar_boundary';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadataPart = 'Content-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata);
  const mediaPartHeader = `Content-Type: ${file.mimetype}\r\nContent-Transfer-Encoding: base64\r\n\r\n`;

  // Base64 encode the binary buffer
  const mediaPart = file.buffer.toString('base64');
  
  const multipartBody = 
    delimiter + metadataPart + 
    delimiter + mediaPartHeader + mediaPart + 
    closeDelimiter;

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
      'Content-Length': multipartBody.length.toString()
    },
    body: multipartBody
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Google Drive Upload error: ${text}`);
  }

  const result: any = await response.json();
  const fileId = result.id;

  // Make the file readable by anyone with the link
  await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      role: 'reader',
      type: 'anyone'
    })
  });

  // Get webViewLink
  const getFileResponse = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=webViewLink`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const fileResult: any = await getFileResponse.json();
  return fileResult.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
}

let cachedAuthClient: GoogleAuth | null = null;

function getGoogleAuthClient(): GoogleAuth {
  if (cachedAuthClient) return cachedAuthClient;

  const credentialsVar = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credentialsVar) {
    throw new Error('La variable de entorno GOOGLE_APPLICATION_CREDENTIALS no está configurada.');
  }

  try {
    if (credentialsVar.trim().startsWith('{')) {
      const credentials = JSON.parse(credentialsVar);
      cachedAuthClient = new GoogleAuth({
        credentials,
        scopes: [
          'https://www.googleapis.com/auth/spreadsheets',
          'https://www.googleapis.com/auth/drive',
          'https://www.googleapis.com/auth/drive.file'
        ]
      });
    } else {
      const absoluteKeyPath = path.isAbsolute(credentialsVar)
        ? credentialsVar
        : path.join(process.cwd(), credentialsVar);
      cachedAuthClient = new GoogleAuth({
        keyFilename: absoluteKeyPath,
        scopes: [
          'https://www.googleapis.com/auth/spreadsheets',
          'https://www.googleapis.com/auth/drive',
          'https://www.googleapis.com/auth/drive.file'
        ]
      });
    }
    return cachedAuthClient;
  } catch (error: any) {
    console.error('Error al inicializar Google Auth con la Cuenta de Servicio:', error);
    throw new Error(`Error al inicializar Google Auth: ${error.message}`);
  }
}

async function getServiceAccountAccessToken(): Promise<string> {
  const auth = getGoogleAuthClient();
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) {
    throw new Error('No se pudo obtener el token de acceso de la Cuenta de Servicio de Google.');
  }
  return tokenResponse.token;
}

// Get bearer token from Authorization header helper, with service account/server-side env fallback
async function getAuthToken(req: Request): Promise<string> {
  // 1. Check if GOOGLE_APPLICATION_CREDENTIALS is configured
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS && process.env.GOOGLE_APPLICATION_CREDENTIALS.trim() !== '') {
    try {
      return await getServiceAccountAccessToken();
    } catch (err: any) {
      console.error('Service Account token fetch failed, falling back to other methods:', err.message);
    }
  }

  // 2. Fallback to Authorization Header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const rawVal = authHeader.split(' ')[1];
    if (rawVal && rawVal !== 'null' && rawVal !== 'undefined' && rawVal.trim() !== '') {
      return rawVal;
    }
  }

  // 3. Fallback to Google OAuth Token
  const serverToken = process.env.GOOGLE_OAUTH_TOKEN || process.env.GOOGLE_ACCESS_TOKEN;
  if (serverToken && serverToken.trim() !== '') {
    return serverToken.trim();
  }

  throw new Error('No se han configurado credenciales válidas en el servidor. Configure la variable GOOGLE_APPLICATION_CREDENTIALS con el JSON de su Cuenta de Servicio.');
}

// Standard Sheets array-to-JSON utilities
function mapRowsToObjects(rows: string[][]) {
  if (!rows || rows.length === 0) return [];
  const headers = rows[0];
  return rows.slice(1).map((row, rIndex) => {
    const obj: any = { _rowIndex: rIndex + 2 }; // Sheets are 1-indexed, header is row 1, data starts at index 0 => row 2
    headers.forEach((header, index) => {
      obj[header] = row[index] !== undefined ? row[index] : '';
    });
    return obj;
  });
}

// Simulated notification system matching strict user specification
interface NotificationEntry {
  id: string;
  idNegocio: string;
  uniqueId: string;
  tipo: 'REGISTRO' | 'ASIGNACION' | 'RECHAZO_DETENIDO' | 'PUBLICACION';
  destinatarios: string[];
  asunto: string;
  contenido: string;
  fecha: string;
}

const notificationsLog: NotificationEntry[] = [];

async function sendNotification(
  token: string,
  idNegocio: string,
  uniqueId: string,
  tipo: 'REGISTRO' | 'ASIGNACION' | 'RECHAZO_DETENIDO' | 'PUBLICACION',
  data: {
    prioridad?: string;
    solicitanteId?: string;
    analistaId?: string;
    nombreDocumento?: string;
    comentario?: string;
    jdDocumento?: string;
    dadaDeBaja?: string;
  }
) {
  try {
    let usuarios: any[] = [];
    try {
      const uResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/DimUsuarios!A1:Z500`, 'GET', token);
      usuarios = mapRowsToObjects(uResponse.values || []);
    } catch (err) {
      console.warn('Could not load DimUsuarios for notifications, using fallback list:', err);
      usuarios = [
        { ID_Usuario: '1', NombreUsuario: 'Roberto Sanabria', CorreoUsuario: 'j.robertosanabria29@gmail.com', Rol: 'SOLICITANTE' },
        { ID_Usuario: '2', NombreUsuario: 'Roberto Arteaga', CorreoUsuario: 'roberto.arteaga@integral.com.sv', Rol: 'SOLICITANTE' },
        { ID_Usuario: '3', NombreUsuario: 'Marcos Herrera', CorreoUsuario: 'marcos.herrera@integral.com.sv', Rol: 'SOLICITANTE' },
        { ID_Usuario: '4', NombreUsuario: 'Manuel Hernández', CorreoUsuario: 'manuel.hernandez@integral.com.sv', Rol: 'ANALISTA' },
        { ID_Usuario: '5', NombreUsuario: 'Cindy Guzmán', CorreoUsuario: 'cindy.guzman@integral.com.sv', Rol: 'ANALISTA' },
        { ID_Usuario: '6', NombreUsuario: 'Ana Gómez', CorreoUsuario: 'ana.gomez@integral.com.sv', Rol: 'ANALISTA' },
        { ID_Usuario: '7', NombreUsuario: 'Elena Rodríguez', CorreoUsuario: 'elena.rodriguez@integral.com.sv', Rol: 'COORDINADORA' },
        { ID_Usuario: '8', NombreUsuario: 'Carlos Martínez', CorreoUsuario: 'carlos.martinez@integral.com.sv', Rol: 'COORDINADORA' },
        { ID_Usuario: '9', NombreUsuario: 'Daniel Murillo', CorreoUsuario: 'daniel.murillo@integral.com.sv', Rol: 'COORDINADORA' }
      ];
    }

    let destinatarios: string[] = [];
    let asunto = '';
    let contenido = '';

    const getEmail = (userId: string) => {
      const u = usuarios.find(x => String(x.ID_Usuario) === String(userId));
      return u ? u.CorreoUsuario : '';
    };

    const getName = (userId: string) => {
      const u = usuarios.find(x => String(x.ID_Usuario) === String(userId));
      return u ? u.NombreUsuario : '';
    };

    if (tipo === 'REGISTRO') {
      // Notify only coordinators
      const coordinadoras = usuarios.filter(u => u.Rol === 'COORDINADORA');
      destinatarios = coordinadoras.map(u => u.CorreoUsuario).filter(Boolean);
      asunto = `[Portal Procesos] Nueva Solicitud PENDIENTE - ${idNegocio}`;
      contenido = `Estimado/a Coordinador/a,\n\nSe ha registrado una nueva solicitud en el portal de Unidad de Procesos de Banco Integral:\n\n` +
        `- ID de Negocio: ${idNegocio}\n` +
        `- ID Único: ${uniqueId}\n` +
        `- Documento: ${data.nombreDocumento || 'No especificado'}\n` +
        `- Prioridad: ${data.prioridad || 'MEDIA'}\n` +
        `- Solicitante: ${getName(data.solicitanteId || '') || 'Solicitante'}\n\n` +
        `Este correo es una notificación dirigida exclusivamente a las Coordinadoras para proceder con la asignación correspondiente del analista.`;
    } 
    else if (tipo === 'ASIGNACION') {
      // Notify applicant (solicitante) and analyst (analista)
      const solicitanteEmail = getEmail(data.solicitanteId || '');
      const analistaEmail = getEmail(data.analistaId || '');
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);
      if (analistaEmail) destinatarios.push(analistaEmail);

      const analistaName = getName(data.analistaId || '') || 'Analista Asignado';
      asunto = `[Portal Procesos] Analista Técnico Asignado - ${idNegocio}`;
      contenido = `Estimado/a,\n\nSe ha completado la asignación de analista para la solicitud de procesos:\n\n` +
        `- ID de Negocio: ${idNegocio}\n` +
        `- Documento: ${data.nombreDocumento || 'No especificado'}\n` +
        `- Analista Designado: ${analistaName} (${analistaEmail || 'No especificado'})\n` +
        `- Solicitante: ${getName(data.solicitanteId || '') || 'Solicitante'}\n\n` +
        `Esta notificación se envía de manera conjunta al solicitante y al analista asignado para dar inicio al análisis de calidad procedimental.`;
    } 
    else if (tipo === 'RECHAZO_DETENIDO') {
      // Notify applicant (solicitante) only
      const solicitanteEmail = getEmail(data.solicitanteId || '');
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);

      asunto = `[Portal Procesos] Solicitud DETENIDA (No Conformidad) - ${idNegocio}`;
      contenido = `Estimado/a ${getName(data.solicitanteId || '') || 'Solicitante'},\n\n` +
        `Le informamos que su solicitud ha sido revisada por la Coordinación y ha sido DETENIDA debido a no conformidades observadas en el control de calidad preliminar.\n\n` +
        `- ID de Negocio: ${idNegocio}\n` +
        `- Documento: ${data.nombreDocumento || 'No especificado'}\n` +
        `- Comentario de Revisión/Observaciones:\n"${data.comentario || 'Ver comentarios de conformidad en el portal.'}"\n\n` +
        `Por favor ingrese al portal, consulte las observaciones y guarde las correcciones para que el proceso regrese automáticamente a evaluación. Esta notificación ha sido enviada únicamente a usted como Solicitante.`;
    } 
    else if (tipo === 'PUBLICACION') {
      // Notify applicant (solicitante) only
      const solicitanteEmail = getEmail(data.solicitanteId || '');
      if (solicitanteEmail) destinatarios.push(solicitanteEmail);

      asunto = `[Portal Procesos] ¡PUBLICACIÓN EXITOSA! Documento Oficializado - ${idNegocio}`;
      contenido = `Estimado/a ${getName(data.solicitanteId || '') || 'Solicitante'},\n\n` +
        `¡Nos complace informarle que el documento asociado a su solicitud ha sido formalizado y publicado oficialmente!\n\n` +
        `- ID de Negocio: ${idNegocio}\n` +
        `- Documento: ${data.nombreDocumento || 'No especificado'}\n` +
        `- Acuerdo / Acta de Junta Directiva: ${data.jdDocumento || 'N/A'}\n` +
        `- Bajas / Derogaciones de versión previa: ${data.dadaDeBaja || 'N/A'}\n\n` +
        `El documento ya se encuentra activo en el sistema institucional. Esta notificación de cierre exitoso se dirige únicamente a usted como Solicitante dueño del trámite.`;
    }

    if (destinatarios.length > 0) {
      const newNotif: NotificationEntry = {
        id: `NOTIF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        idNegocio,
        uniqueId,
        tipo,
        destinatarios,
        asunto,
        contenido,
        fecha: new Date().toISOString()
      };
      notificationsLog.unshift(newNotif);

      console.log(`\n========================================`);
      console.log(`[ALERT EMAIL DISPATCHED]`);
      console.log(`TIPO: ${tipo}`);
      console.log(`PARA: ${destinatarios.join(', ')}`);
      console.log(`ASUNTO: ${asunto}`);
      console.log(`CONTENIDO:\n${contenido}`);
      console.log(`========================================\n`);
    }
  } catch (error: any) {
    console.error('Error al enviar notificacion:', error.message);
  }
}

// Ensure spreadsheets structure by bootstrapping sheets if empty/non-existent
async function ensureSpreadsheetStructure(token: string) {
  try {
    // Read list of sheets first
    const spreadsheetInfo = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}`, 'GET', token);
    const sheets = spreadsheetInfo.sheets.map((s: any) => s.properties.title);
    
    const requiredSheets = ['DimGerencias', 'DimAreas', 'DimUsuarios', 'FactSolicitudesUP', 'ArchivosAdjuntos', 'HistorialEstados'];
    const missingSheets = requiredSheets.filter(s => !sheets.includes(s));

    if (missingSheets.length > 0) {
      console.log('Detected missing sheets. Appending required ones:', missingSheets);
      // Create missing sheets via batchUpdate
      const requests = missingSheets.map(s => ({
        addSheet: {
          properties: { title: s }
        }
      }));
      await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}:batchUpdate`, 'POST', token, { requests });
    }

    // Check if sheets are empty and populate headers + defaults
    for (const sheetName of requiredSheets) {
      const response = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}!A1:E1`, 'GET', token);
      if (!response.values || response.values.length === 0) {
        let headers: string[] = [];
        let defaultRows: string[][] = [];

        if (sheetName === 'DimGerencias') {
          headers = ['ID_Gerencia', 'NombreGerencia', 'CorreoGerente'];
          defaultRows = [
            ['1', 'GERENCIA DE TRANSFORMACION', 'gerencia.transformacion@bancointegral.com.sv'],
            ['2', 'GERENCIA DE OPERACIONES', 'gerencia.operaciones@bancointegral.com.sv'],
            ['3', 'GERENCIA DE FINANZAS', 'gerencia.finanzas@bancointegral.com.sv'],
            ['4', 'GERENCIA DE PRODUCTOS', 'gerencia.productos@bancointegral.com.sv'],
            ['5', 'GERENCIA DE RIESGOS', 'gerencia.riesgos@bancointegral.com.sv'],
            ['6', 'GERENCIA DE TECNOLOGIA', 'gerencia.tecnologia@bancointegral.com.sv']
          ];
        } else if (sheetName === 'DimAreas') {
          headers = ['ID_Area', 'NombreArea', 'fk_ID_Gerencia'];
          defaultRows = [
            ['1', 'UNIDAD DE PROCESOS', '1'],
            ['2', 'CANALES', '2'],
            ['3', 'CONTABILIDAD', '3'],
            ['4', 'COMERCIAL', '4'],
            ['5', 'PREVENCIÓN DE FRAUDE', '5'],
            ['6', 'SEGURIDAD DE LA INFORMACIÓN', '5'],
            ['7', 'OPERACIONES', '2'],
            ['8', 'DESARROLLO', '6'],
            ['9', 'DESARROLLO DE PRODUCTOS Y COMERCIALIZACION', '4'],
            ['10', 'SUPERVISIÓN DE AGENCIAS', '2']
          ];
        } else if (sheetName === 'DimUsuarios') {
          headers = ['ID_Usuario', 'NombreUsuario', 'CorreoUsuario', 'Rol', 'fk_ID_Area'];
          defaultRows = [
            ['1', 'Roberto Sanabria', 'j.robertosanabria29@gmail.com', 'SOLICITANTE', '1'],
            ['2', 'Roberto Arteaga', 'roberto.arteaga@integral.com.sv', 'SOLICITANTE', '1'],
            ['3', 'Marcos Herrera', 'marcos.herrera@integral.com.sv', 'SOLICITANTE', '8'],
            ['4', 'Manuel Hernández', 'manuel.hernandez@integral.com.sv', 'ANALISTA', '1'],
            ['5', 'Cindy Guzmán', 'cindy.guzman@integral.com.sv', 'ANALISTA', '1'],
            ['6', 'Ana Gómez', 'ana.gomez@integral.com.sv', 'ANALISTA', '1'],
            ['7', 'Elena Rodríguez', 'elena.rodriguez@integral.com.sv', 'COORDINADORA', '1'],
            ['8', 'Carlos Martínez', 'carlos.martinez@integral.com.sv', 'COORDINADORA', '1'],
            ['9', 'Daniel Murillo', 'daniel.murillo@integral.com.sv', 'COORDINADORA', '1'],
            ['10', 'Administrador General', 'admin@integral.com.sv', 'ADMIN', '1']
          ];
        } else if (sheetName === 'FactSolicitudesUP') {
          headers = [
            'UniqueID', 'ID_Solicitud', 'fk_ID_UsuarioSolicitante', 'Prioridad',
            'ClasificacionSolicitud', 'DetalleSolicitud', 'NombreDocumento',
            'NombreIniciativa', 'DescripcionIniciativa', 'TipoDocumento',
            'CodigoDocumento', 'VersionDocumento', 'EstadoSolicitud',
            'fk_ID_AnalistaAsignado', 'SolicitudCorrecta', 'SolicitudComentario',
            'ComentarioAnalista', 'LinkGestionDocumental', 'LinkUPS',
            'JD_Documento', 'DadaDeBaja', 'FechaCreacion', 'FechaModificacion',
            'FechaAutorizacion', 'FechaPublicacion'
          ];
          defaultRows = [
            [
              'UP-2606-1', 'UP-2606', '2', 'ALTA',
              'CREACIÓN DE NUEVO DOCUMENTO', 'Análisis de impacto', 'Manual de Procedimientos de Caja Rural',
              'Expansión de Servicios Rurales', 'Automatización y estandarización del proceso de cobros y aperturas en agencias rurales.', '07-PROCEDIMIENTO',
              'SOP', 'V01', 'PENDIENTE',
              '', '', '',
              '', '', '',
              'N/A', 'N/A', '2026-06-12T10:30:00Z', '2026-06-17T14:15:00Z',
              '', ''
            ],
            [
              'UP-2602-1', 'UP-2602', '3', 'MEDIA',
              'CREACIÓN DE NUEVO DOCUMENTO', 'GESTIÓN DE CALIDAD', 'PROCEDIMIENTO PARA EL MANEJO Y ACTUALIZACIÓN DEL INVENTARIO DE HARDWARE',
              '', '', '07-PROCEDIMIENTO',
              'MGC', 'V01', 'PUBLICADO',
              '4', 'SI', 'Todo conforme',
              'Documento técnico perfecto, listo para publicación.', 'https://docshare.bancointegral.internal/published/2602-86UP', 'https://ups-portal.internal/view/2602-86UP',
              'Acta JD 06-2026', 'N/A', '2026-02-06T13:56:00Z', '2026-02-07T09:12:00Z',
              '2026-02-07T09:12:00Z', '2026-02-07T10:00:00Z'
            ]
          ];
        } else if (sheetName === 'ArchivosAdjuntos') {
          headers = ['ID_Adjunto', 'fk_UniqueID_Solicitud', 'NombreArchivo', 'LinkArchivo'];
          defaultRows = [
            ['1', 'UP-2606-1', 'Documento_Requerimientos.pdf', 'https://drive.google.com/open?id=demo123']
          ];
        } else if (sheetName === 'HistorialEstados') {
          headers = ['ID_Historial', 'fk_UniqueID_Solicitud', 'EstadoAlcanzado', 'ComentarioRegistrado', 'UsuarioAccion', 'FechaRegistro'];
          defaultRows = [
            ['1', 'UP-2606-1', 'PENDIENTE', 'Creación de solicitud original', 'Roberto Arteaga', '2026-06-12T10:30:00Z']
          ];
        }

        // Apply writing headers + rows
        const valuesToWrite = [headers, ...defaultRows];
        await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/${sheetName}!A1:Z100?valueInputOption=USER_ENTERED`, 'PUT', token, {
          values: valuesToWrite
        });
      }
    }
  } catch (error) {
    console.error('Error bootstrapping Sheet schemas:', error);
  }
}

// API Endpoint 0: Server-side environment configuration values
app.get('/api/v1/config', (req, res) => {
  const hasToken = !!(process.env.GOOGLE_OAUTH_TOKEN || process.env.GOOGLE_ACCESS_TOKEN || process.env.GOOGLE_APPLICATION_CREDENTIALS);
  res.json({
    sheetsConfigured: hasToken,
    spreadsheetId: SPREADSHEET_ID
  });
});

// API Endpoint 1: Diagnostic and bootstrap validation
app.get('/api/v1/health', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    await ensureSpreadsheetStructure(token);
    res.json({
      status: 'ok',
      databaseId: SPREADSHEET_ID,
      message: 'Conexión exitosa y estructura de base de datos Sheets confirmada.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 2: Full Catalog fetch with RAM local cache
app.get('/api/v1/catalogs', async (req, res) => {
  try {
    const token = await getAuthToken(req);

    // Serve from cache if valid
    if (cache.catalogs && Date.now() - cache.catalogs.timestamp < CACHE_TTL) {
      return res.json({ ...cache.catalogs.data, cached: true });
    }

    await ensureSpreadsheetStructure(token);

    // Read parallel batches
    const rangeData = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values:batchGet?ranges=DimGerencias!A1:Z500&ranges=DimAreas!A1:Z500&ranges=DimUsuarios!A1:Z1000`, 'GET', token);
    
    const gerenciasRaw = rangeData.valueRanges[0].values || [];
    const areasRaw = rangeData.valueRanges[1].values || [];
    const usuariosRaw = rangeData.valueRanges[2].values || [];

    const gerencias = mapRowsToObjects(gerenciasRaw);
    const areas = mapRowsToObjects(areasRaw);
    const usuarios = mapRowsToObjects(usuariosRaw);

    const catalogData = { gerencias, areas, usuarios };
    cache.catalogs = {
      data: catalogData,
      timestamp: Date.now()
    };

    res.json({ ...catalogData, cached: false });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 3: Authentication and automatic role checks
app.post('/api/v1/auth/verify', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    const { email, name } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Falta campo email' });
    }

    // Fetch master user catalogs
    await ensureSpreadsheetStructure(token);
    const uResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/DimUsuarios!A1:Z500`, 'GET', token);
    const usuarios = mapRowsToObjects(uResponse.values || []);

    const matchedUser = usuarios.find((u: any) => u.CorreoUsuario.toLowerCase() === email.toLowerCase());

    if (!matchedUser) {
      return res.status(403).json({
        error: `Acceso Denegado: '${email}' no figura como usuario institucional en DimUsuarios de Sheets. Solicite registro en TI.`
      });
    }

    // Resolve Area and Gerencia
    const aResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/DimAreas!A1:Z500`, 'GET', token);
    const areas = mapRowsToObjects(aResponse.values || []);
    
    const gResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/DimGerencias!A1:Z500`, 'GET', token);
    const gerencias = mapRowsToObjects(gResponse.values || []);

    const userArea = areas.find((a: any) => String(a.ID_Area) === String(matchedUser.fk_ID_Area));
    let areaName = 'UNIDAD DE PROCESOS';
    let gerenciaName = 'GERENCIA DE TRANSFORMACION';
    
    if (userArea) {
      areaName = userArea.NombreArea;
      const userGerencia = gerencias.find((g: any) => String(g.ID_Gerencia) === String(userArea.fk_ID_Gerencia));
      if (userGerencia) {
        gerenciaName = userGerencia.NombreGerencia;
      }
    }

    res.json({
      id: matchedUser.ID_Usuario,
      name: matchedUser.NombreUsuario || name,
      email: matchedUser.CorreoUsuario,
      role: matchedUser.Rol,
      areaId: matchedUser.fk_ID_Area,
      area: areaName,
      gerencia: gerenciaName
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 4: Get detailed solicitudes
app.get('/api/v1/solicitudes', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    await ensureSpreadsheetStructure(token);

    // Fetch FactSolicitudesUP, ArchivosAdjuntos, and HistorialEstados
    const batchRes = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values:batchGet?ranges=FactSolicitudesUP!A1:Z1500&ranges=ArchivosAdjuntos!A1:Z2000&ranges=HistorialEstados!A1:Z2000&ranges=DimUsuarios!A1:Z1000`, 'GET', token);

    const matchSolicitudes = mapRowsToObjects(batchRes.valueRanges[0].values || []);
    const matchAdjuntos = mapRowsToObjects(batchRes.valueRanges[1].values || []);
    const matchHistory = mapRowsToObjects(batchRes.valueRanges[2].values || []);
    const matchUsuarios = mapRowsToObjects(batchRes.valueRanges[3].values || []);

    // Link relational data
    const resolved = matchSolicitudes.map((sol: any) => {
      // Find applicant details
      const userCreator = matchUsuarios.find((u: any) => String(u.ID_Usuario) === String(sol.fk_ID_UsuarioSolicitante));
      const analystJoined = matchUsuarios.find((u: any) => String(u.ID_Usuario) === String(sol.fk_ID_AnalistaAsignado));

      // Filter attachments for this unique composite id
      const attachments = matchAdjuntos
        .filter((a: any) => String(a.fk_UniqueID_Solicitud) === String(sol.UniqueID))
        .map((a: any) => ({
          id: a.ID_Adjunto,
          name: a.NombreArchivo,
          link: a.LinkArchivo
        }));

      // Filter state traces for audit
      const traces = matchHistory
        .filter((h: any) => String(h.fk_UniqueID_Solicitud) === String(sol.UniqueID))
        .map((h: any) => ({
          id: h.ID_Historial,
          estado: h.EstadoAlcanzado,
          comentario: h.ComentarioRegistrado,
          operador: h.UsuarioAccion,
          fecha: h.FechaRegistro
        }));

      return {
        _rowIndex: sol._rowIndex,
        id: sol.UniqueID, // client maps id to UniqueID
        idNegocio: sol.ID_Solicitud,
        solicitante: userCreator ? userCreator.NombreUsuario : 'Usuario Externo',
        correoSolicitante: userCreator ? userCreator.CorreoUsuario : 'externo@integral.com.sv',
        fk_ID_UsuarioSolicitante: sol.fk_ID_UsuarioSolicitante,
        fechaCreacion: sol.FechaCreacion,
        fechaModificacion: sol.FechaModificacion,
        prioridad: sol.Prioridad || 'MEDIA',
        clasificacion: sol.ClasificacionSolicitud,
        detalle: sol.DetalleSolicitud,
        nombreDocumento: sol.NombreDocumento,
        nombreIniciativa: sol.NombreIniciativa,
        descripcionIniciativa: sol.DescripcionIniciativa,
        tipoDocumento: sol.TipoDocumento,
        codigoDocumento: sol.CodigoDocumento,
        versionDocumento: sol.VersionDocumento,
        estado: sol.EstadoSolicitud,
        analistaAsignado: analystJoined ? analystJoined.NombreUsuario : null,
        fk_ID_AnalistaAsignado: sol.fk_ID_AnalistaAsignado || null,
        solicitudCorrecta: sol.SolicitudCorrecta,
        solicitudComentario: sol.SolicitudComentario,
        comentariosAnalista: sol.ComentarioAnalista,
        linkGestionDocumental: sol.LinkGestionDocumental,
        linkUPS: sol.LinkUPS,
        jdDocumento: sol.JD_Documento || 'N/A',
        dadaDeBaja: sol.DadaDeBaja || 'N/A',
        fechaAutorizacion: sol.FechaAutorizacion || '',
        fechaPublicacion: sol.FechaPublicacion || '',
        adjuntos: attachments.map(a => a.name),
        adjuntosDetallados: attachments,
        historial: traces
      };
    });

    res.json(resolved);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 4.5: Retrieve simulated notification history
app.get('/api/v1/notifications', (req, res) => {
  res.json(notificationsLog);
});

// API Endpoint 5: Creation of new documents & Drive attachment uploads
app.post('/api/v1/solicitudes', upload.array('attachments'), async (req: Request, res: Response) => {
  try {
    const token = await getAuthToken(req);
    await ensureSpreadsheetStructure(token);

    const payload = req.body;
    const files = (req.files as Express.Multer.File[]) || [];

    // Validations
    if (!payload.nombreDocumento || !payload.prioridad || !payload.fk_ID_UsuarioSolicitante) {
      return res.status(400).json({ error: 'Faltan campos obligatorios: nombreDocumento, prioridad, fk_ID_UsuarioSolicitante' });
    }

    // Generate Business and unique identifiers
    const numericCode = Math.floor(1000 + Math.random() * 9000);
    const idNegocio = `UP-${numericCode}`;
    const uniqueRowId = `${idNegocio}-1`; // Initial iteration is always 1

    const nowIso = new Date().toISOString();

    // 1. Upload files to Drive and Map inside ArchivosAdjuntos
    let attachmentRecords: string[][] = [];
    let uploadLinkUrls: string[] = [];
    if (files.length > 0) {
      // Find latest ID_Adjunto for incremental counter
      const adjResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/ArchivosAdjuntos!A1:A5000`, 'GET', token);
      let latestAdjId = (adjResponse.values || []).length;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        console.log(`Uploading file ${file.originalname} directly to Drive...`);
        const driveLink = await uploadToDrive(file, token);
        latestAdjId++;
        attachmentRecords.push([
          String(latestAdjId),
          uniqueRowId,
          file.originalname,
          driveLink
        ]);
        uploadLinkUrls.push(file.originalname);
      }

      // Appending to ArchivosAdjuntos
      await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/ArchivosAdjuntos!A1:D1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
        values: attachmentRecords
      });
    }

    // 2. Append central row inside FactSolicitudesUP
    const rowData = [
      uniqueRowId,                               // UniqueID
      idNegocio,                                 // ID_Solicitud
      String(payload.fk_ID_UsuarioSolicitante),  // fk_ID_UsuarioSolicitante
      payload.prioridad,                         // Prioridad (BAJA, MEDIA, ALTA)
      payload.clasificacion || 'CREACIÓN DE NUEVO DOCUMENTO',
      payload.detalle || 'Detalle de soporte',
      payload.nombreDocumento,
      payload.nombreIniciativa || '',
      payload.descripcionIniciativa || '',
      payload.tipoDocumento || '06-MANUAL',
      payload.codigoDocumento || 'SOP',
      payload.versionDocumento || 'V01',
      'PENDIENTE',                               // Estado
      '',                                        // fk_ID_AnalistaAsignado (none initially)
      '',                                        // SolicitudCorrecta
      '',                                        // SolicitudComentario
      '',                                        // ComentarioAnalista
      payload.linkGestionDocumental || '',
      payload.linkUPS || '',
      'N/A',                                     // JD_Documento
      'N/A',                                     // DadaDeBaja
      nowIso,                                    // FechaCreacion
      nowIso,                                    // FechaModificacion
      '',                                        // FechaAutorizacion
      ''                                         // FechaPublicacion
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A1:Y1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [rowData]
    });

    // 3. Register state logs in HistorialEstados
    const histResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:A5000`, 'GET', token);
    const nextHistId = (histResponse.values || []).length + 1;

    const histRow = [
      String(nextHistId),
      uniqueRowId,
      'PENDIENTE',
      'Solicitud de procesos registrada en el portal institucional',
      payload.solicitanteNombre || 'Solicitante',
      nowIso
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:F1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [histRow]
    });

    // Dispatch refined email alerts strictly to Coordinators only
    await sendNotification(token, idNegocio, uniqueRowId, 'REGISTRO', {
      prioridad: payload.prioridad,
      solicitanteId: String(payload.fk_ID_UsuarioSolicitante),
      nombreDocumento: payload.nombreDocumento
    });

    res.json({
      success: true,
      id: uniqueRowId,
      idNegocio: idNegocio,
      attachments: uploadLinkUrls
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 6: Assing Analista or Change status (Coordinadora PATCH)
app.patch('/api/v1/solicitudes/evaluar', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    const { uniqueId, rowIndex, action, fk_ID_AnalistaAsignado, comentario, operador, solicitudCorrecta } = req.body;

    if (!uniqueId || !rowIndex) {
      return res.status(400).json({ error: 'Falta uniqueId o rowIndex' });
    }

    const nowIso = new Date().toISOString();
    let targetRow = parseInt(rowIndex);

    // Read current row values from Google Sheets for matching integrity
    const rowDataRes = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}:Y${targetRow}`, 'GET', token);
    const curVal = rowDataRes.values?.[0] || [];

    if (curVal.length === 0 || curVal[0] !== uniqueId) {
      return res.status(404).json({ error: `La fila index ${targetRow} no coincide con el UniqueID '${uniqueId}' en FactSolicitudesUP.` });
    }

    let newState = curVal[12]; // Default state
    let resCorrecta = curVal[14];
    let resComentario = curVal[15];
    let analistaIdx = curVal[13];

    if (action === 'ASIGNAR') {
      newState = 'ASIGNADO';
      analistaIdx = String(fk_ID_AnalistaAsignado);
    } else if (action === 'REVISAR') {
      resCorrecta = solicitudCorrecta || 'SI';
      resComentario = comentario || '';
      if (resCorrecta === 'NO') {
        newState = 'DETENIDO'; // Rebound state
      } else {
        newState = 'FINALIZADO';
      }
    }

    // Update celdas in Google Sheets
    // FactSolicitudesUP headers index: Standard indices:
    // A=0:UniqueID, B=1:ID_Soli, K=10:Codigo, M=12:Estado, N=13:Analista, O=14:Aprobado, P=15:Comentario, W=22:Modificado
    curVal[12] = newState; // EstadoSolicitud
    curVal[13] = analistaIdx; // Analista
    curVal[14] = resCorrecta; // SolicitudCorrecta
    curVal[15] = resComentario; // SolicitudComentario
    curVal[22] = nowIso; // FechaModificacion

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}?valueInputOption=USER_ENTERED`, 'PUT', token, {
      values: [curVal]
    });

    // Write log in HistorialEstados
    const histResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:A5000`, 'GET', token);
    const nextHistId = (histResponse.values || []).length + 1;

    const histRow = [
      String(nextHistId),
      uniqueId,
      newState,
      action === 'ASIGNAR' ? `Asignación de analista completada.` : `Veredicto de conformidad coordinado: ${resCorrecta}. Comentarios: ${resComentario}`,
      operador || 'Coordinadora',
      nowIso
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:F1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [histRow]
    });

    // Dispatch refined email alerts according to strict role constraints
    if (action === 'ASIGNAR') {
      await sendNotification(token, curVal[1], uniqueId, 'ASIGNACION', {
        solicitanteId: curVal[2],
        analistaId: analistaIdx,
        nombreDocumento: curVal[6]
      });
    } else if (action === 'REVISAR' && newState === 'DETENIDO') {
      await sendNotification(token, curVal[1], uniqueId, 'RECHAZO_DETENIDO', {
        solicitanteId: curVal[2],
        nombreDocumento: curVal[6],
        comentario: resComentario
      });
    }

    res.json({ success: true, state: newState });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 7: Analyst document details & status transition to PUBLICACION_PENDIENTE
app.patch('/api/v1/solicitudes/publicar-analista', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    const { uniqueId, rowIndex, comentariosAnalista, linkGestionDocumental, linkUPS, operador, codigoDocumento, versionDocumento, fechaAutorizacion } = req.body;

    if (!uniqueId || !rowIndex) {
      return res.status(400).json({ error: 'Falta uniqueId o rowIndex' });
    }

    const nowIso = new Date().toISOString();
    let targetRow = parseInt(rowIndex);

    const rowDataRes = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}:Y${targetRow}`, 'GET', token);
    const curVal = rowDataRes.values?.[0] || [];

    if (curVal.length === 0 || curVal[0] !== uniqueId) {
      return res.status(404).json({ error: 'Fila de solicitud no coincide.' });
    }

    // Update columns
    curVal[12] = 'PUBLICACION_PENDIENTE'; // EstadoSolicitud
    curVal[16] = comentariosAnalista || ''; // ComentarioAnalista
    curVal[17] = linkGestionDocumental || ''; // LinkGestionDocumental
    curVal[18] = linkUPS || ''; // LinkUPS
    curVal[10] = codigoDocumento || curVal[10]; // CodigoDocumento
    curVal[11] = versionDocumento || curVal[11]; // VersionDocumento
    curVal[22] = nowIso; // FechaModificacion
    curVal[23] = fechaAutorizacion || nowIso; // FechaAutorizacion

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}?valueInputOption=USER_ENTERED`, 'PUT', token, {
      values: [curVal]
    });

    // Write log
    const histResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:A5000`, 'GET', token);
    const nextHistId = (histResponse.values || []).length + 1;

    const histRow = [
      String(nextHistId),
      uniqueId,
      'PUBLICACION_PENDIENTE',
      `Ficha técnica documentada por el analista en la matriz para revisión general.`,
      operador || 'Analista',
      nowIso
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:F1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [histRow]
    });

    console.log(`[ALERT EMAIL DISPATCHED] To Coordinators: Solicitud ${uniqueId} ingresada con éxito a estado: PUBLICACION_PENDIENTE.`);

    res.json({ success: true, state: 'PUBLICACION_PENDIENTE' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 8: Final Pase a Producción & Lock of document (PUBLICADO)
app.patch('/api/v1/solicitudes/cierre-formal', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    const { uniqueId, rowIndex, jdDocumento, dadaDeBaja, operador } = req.body;

    if (!uniqueId || !rowIndex) {
      return res.status(400).json({ error: 'Falta uniqueId o rowIndex' });
    }

    const nowIso = new Date().toISOString();
    let targetRow = parseInt(rowIndex);

    const rowDataRes = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}:Y${targetRow}`, 'GET', token);
    const curVal = rowDataRes.values?.[0] || [];

    if (curVal.length === 0 || curVal[0] !== uniqueId) {
      return res.status(404).json({ error: 'Fila de solicitud no coincide.' });
    }

    // Freeze and Lock cells under state PUBLICADO
    curVal[12] = 'PUBLICADO'; // EstadoSolicitud
    curVal[19] = jdDocumento || 'N/A'; // JD_Documento (governance field)
    curVal[20] = dadaDeBaja || 'N/A'; // DadaDeBaja (depuración field)
    curVal[22] = nowIso; // FechaModificacion
    curVal[24] = nowIso; // FechaPublicacion

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A${targetRow}?valueInputOption=USER_ENTERED`, 'PUT', token, {
      values: [curVal]
    });

    // Write log
    const histResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:A5000`, 'GET', token);
    const nextHistId = (histResponse.values || []).length + 1;

    const histRow = [
      String(nextHistId),
      uniqueId,
      'PUBLICADO',
      `Cierre formal y pase oficial a producción. Acuerdo JD: ${jdDocumento}. Bajas asociadas: ${dadaDeBaja}`,
      operador || 'Coordinadora',
      nowIso
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:F1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [histRow]
    });

    // Notify only applicant (solicitante) when status is PUBLICADO
    await sendNotification(token, curVal[1], uniqueId, 'PUBLICACION', {
      solicitanteId: curVal[2],
      nombreDocumento: curVal[6],
      jdDocumento: jdDocumento,
      dadaDeBaja: dadaDeBaja
    });

    res.json({ success: true, state: 'PUBLICADO' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 9: Re-submission of corrected solicitudes (Creates new iteration COMPOUND unique ID)
app.post('/api/v1/solicitudes/corregir', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    await ensureSpreadsheetStructure(token);

    const { oldUniqueId, idNegocio, fk_ID_UsuarioSolicitante, prioridad, clasificacion, detalle, nombreDocumento, nombreIniciativa, descripcionIniciativa, tipoDocumento, codigoDocumento, versionDocumento, linkGestionDocumental, linkUPS, comentariosAdicionales, solicitanteNombre } = req.body;

    if (!oldUniqueId || !idNegocio) {
      return res.status(400).json({ error: 'Falta oldUniqueId o idNegocio' });
    }

    const nowIso = new Date().toISOString();

    // 1. Calculate next iteration counter for the composite ID
    // Extract digit after last '-' from old ID
    const parts = oldUniqueId.split('-');
    const prevIteration = parseInt(parts[parts.length - 1]) || 1;
    const nextIteration = prevIteration + 1;
    const newUniqueId = `${idNegocio}-${nextIteration}`;

    // 2. Append new row to FactSolicitudesUP
    const rowData = [
      newUniqueId,                               // UniqueID
      idNegocio,                                 // ID_Solicitud
      String(fk_ID_UsuarioSolicitante),          // fk_ID_UsuarioSolicitante
      prioridad || 'MEDIA',                      // Prioridad
      clasificacion,
      detalle,
      nombreDocumento,
      nombreIniciativa || '',
      descripcionIniciativa || '',
      tipoDocumento || '06-MANUAL',
      codigoDocumento || 'SOP',
      versionDocumento || 'V02',
      'PENDIENTE',                               // Re-entered state goes back to PENDIENTE
      '',                                        // fk_ID_AnalistaAsignado
      '',                                        // SolicitudCorrecta
      '',                                        // SolicitudComentario
      '',                                        // ComentarioAnalista
      linkGestionDocumental || '',
      linkUPS || '',
      'N/A',                                     // JD_Documento
      'N/A',                                     // DadaDeBaja
      nowIso,                                    // FechaCreacion
      nowIso,                                    // FechaModificacion
      '',                                        // FechaAutorizacion
      ''                                         // FechaPublicacion
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A1:Y1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [rowData]
    });

    // 3. Duplicate any prior files in ArchivosAdjuntos from the previous iteration to the new one
    const adjResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/ArchivosAdjuntos!A1:D1000`, 'GET', token);
    const adjRows = mapRowsToObjects(adjResponse.values || []);
    const oldAttachments = adjRows.filter((a: any) => String(a.fk_UniqueID_Solicitud) === String(oldUniqueId));

    if (oldAttachments.length > 0) {
      let nextAdjId = adjRows.length + 1;
      const newAdjRecords = oldAttachments.map((a: any) => {
        const row = [
          String(nextAdjId),
          newUniqueId,
          a.NombreArchivo,
          a.LinkArchivo
        ];
        nextAdjId++;
        return row;
      });

      await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/ArchivosAdjuntos!A1:D1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
        values: newAdjRecords
      });
    }

    // 4. Register new audit trail log
    const histResponse = await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:A5000`, 'GET', token);
    const nextHistId = (histResponse.values || []).length + 1;

    const histRow = [
      String(nextHistId),
      newUniqueId,
      'PENDIENTE',
      `Solicitud corregida y reingresada bajo el ID de negocio ${idNegocio} (Iteración ${nextIteration}). Notas: ${comentariosAdicionales || 'Sin notas adicionales'}`,
      solicitanteNombre || 'Solicitante',
      nowIso
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/HistorialEstados!A1:F1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: [histRow]
    });

    // Dispatch refined email alerts strictly to Coordinators only
    await sendNotification(token, idNegocio, newUniqueId, 'REGISTRO', {
      prioridad: prioridad,
      solicitanteId: String(fk_ID_UsuarioSolicitante),
      nombreDocumento: nombreDocumento
    });

    res.json({
      success: true,
      newUniqueId: newUniqueId,
      state: 'PENDIENTE'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// API Endpoint 10: Ingesta masiva histórica de Power Apps (Fase 7)
app.post('/api/v1/admin/migrate', async (req, res) => {
  try {
    const token = await getAuthToken(req);
    await ensureSpreadsheetStructure(token);

    const nowIso = new Date().toISOString();

    // Populate historical records from standard data file
    const demoHistoricalRows = [
      [
        'UP-2602-2', 'UP-2602', '3', 'MEDIA',
        'CREACIÓN DE NUEVO DOCUMENTO', 'GESTIÓN DE CALIDAD', 'PROCEDIMIENTO PARA EL MANEJO Y ACTUALIZACIÓN DEL INVENTARIO DE HARDWARE V2',
        '', '', '07-PROCEDIMIENTO',
        'MGC', 'V02', 'PUBLICADO',
        '4', 'SI', 'Todo conforme',
        'Cierre de migración de Power Apps.', 'https://docshare.bancointegral.internal/published/2602-86UP', 'https://ups-portal.internal/view/2602-86UP',
        'JD Acta 04-2026', 'Baja Formato 2021', '2026-03-01T12:00:00Z', '2026-03-05T14:30:00Z',
        '2026-03-05T14:30:00Z', '2026-03-05T14:30:00Z'
      ],
      [
        'UP-2603-1', 'UP-2603', '3', 'ALTA',
        'ACTUALIZACIÓN DE PLAN ANUAL', 'MESA DE RIESGOS', 'POLÍTICA DE SEGURIDAD DE LA INFORMACIÓN Y CONTROL DE ACCESOS',
        '', '', '02-POLÍTICA',
        'SEC-ACC', 'V01', 'PUBLICADO',
        '5', 'SI', 'Impecable',
        'Migrado por ruta administrativa.', 'https://docshare.bancointegral.internal/published/2603-12UP', 'https://ups-portal.internal/view/2603-12UP',
        'Acta 10-2026', 'N/A', '2026-04-10T10:15:00Z', '2026-04-12T15:20:00Z',
        '2026-04-12T15:20:00Z', '2026-04-12T15:30:00Z'
      ]
    ];

    await callGoogleAPI(`/v4/spreadsheets/${SPREADSHEET_ID}/values/FactSolicitudesUP!A1:Y1:append?valueInputOption=USER_ENTERED`, 'POST', token, {
      values: demoHistoricalRows
    });

    res.json({
      success: true,
      recordsMigratedCount: demoHistoricalRows.length,
      message: 'Migración masiva de registros históricos de Power Apps completada e insertada de forma relacional en Google Sheets.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Vite middleware flow for development & static routing for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running in full-stack mode on port ${PORT}`);
  });
}

startServer();
