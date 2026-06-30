# Especificación Técnica de Arquitectura: Integración de Datos, Autenticación y Estrategia de Migración a Google Apps Script

**Documento de Especificación de Software**  
**Proyecto:** Portal de la Unidad de Procesos de Banco Integral  
**Estado:** Aprobado / Referencia Técnica Oficial  
**Rol Redactor:** Arquitecto de Software Senior y Líder de Datos  

---

## 1. DISEÑO DE BASE DE DATOS (GOOGLE SHEETS AS A DATABASE)

Para garantizar la durabilidad y centralización de la información corporativa sin incurrir en costos elevados de licencias de bases de datos relacionales tradicionales, la Unidad de Procesos de Banco Integral utiliza un libro de **Google Sheets** como su motor transaccional y relacional. Esta sección define la estructura de las hojas, los esquemas de datos y las estrategias de persistencia resiliente.

### 1.1 Estructura Exacta de Pestañas (Esquema de Tablas)

El libro de Google Sheets contiene tres pestañas principales que interactúan de forma relacional mediante claves foráneas y campos correlativos:

#### Pestaña A: `FactSolicitudes`
Esta pestaña almacena de manera desnormalizada e histórica todas las iniciativas de diseño, rediseño o derogación de procesos institucionales.

| Columna | Nombre de Cabecera | Tipo de Dato | Descripción / Reglas | Ejemplo |
|:---|:---|:---|:---|:---|
| A | `id` | Texto (UUID) | Identificador físico global autogenerado. | `sol_89f027b1-91a0` |
| B | `idNegocio` | Texto (Correlativo) | Identificador lógico de negocio. Formato: `INI-YYYY-Correlativo`. | `INI-2026-005` |
| C | `fk_ID_UsuarioSolicitante`| Texto / Número | ID de referencia del usuario que registró el caso. Enlace con `DimUsuarios`. | `1` |
| D | `nombreSolicitante` | Texto | Nombre completo del solicitante. | `Roberto Sanabria` |
| E | `correoSolicitante` | Texto (Email) | Correo institucional de Banco Integral. | `j.robertosanabria29@gmail.com` |
| F | `areaSolicitante` | Texto | Departamento o gerencia dueña de la iniciativa. | `Gerencia de Operaciones` |
| G | `nombreDocumento` | Texto | Título oficial del proceso/normativa a evaluar. | `Manual de Apertura Digital` |
| H | `tipoDocumento` | Texto (Enum) | Tipo de proceso: `MANUAL`, `POLITICA`, `INSTRUCTIVO`, `PROCESO`. | `MANUAL` |
| I | `prioridad` | Texto (Enum) | Clasificación de criticidad: `ALTA`, `MEDIA`, `BAJA`. | `ALTA` |
| J | `objetivo` | Texto (Largo) | Justificación técnica del proceso propuesto. | `Habilitar la captura no presencial...` |
| K | `estado` | Texto (Enum) | Estados del flujo de trabajo: `PENDIENTE`, `ASIGNADO`, `EN_PROCESO`, `EN_REVISION`, `FINALIZADO`, `PUBLICADO`, `DETENIDO`. | `PENDIENTE` |
| L | `analistaAsignado` | Texto (Opcional) | Nombre del Analista Técnico encargado. | `Manuel Hernández` |
| M | `comentarioRechazo` | Texto (Opcional) | Justificación de no conformidad cuando pasa a `DETENIDO`. | `Falta matriz de riesgos operativos.` |
| N | `fechaCreacion` | Texto (ISO 8601) | Timestamp exacto del primer registro. | `2026-06-28T14:00:00.000Z` |
| O | `fechaActualizacion` | Texto (ISO 8601) | Timestamp del último cambio de estado. | `2026-06-28T14:30:00.000Z` |
| P | `documentoAdjuntoUrl` | Texto (URL) | Link al archivo temporal o definitivo en Google Drive. | `https://drive.google.com/...` |
| Q | `jdDocumento` | Texto (Opcional) | Número de Acta o Acuerdo de Junta Directiva para publicación. | `Acta No. 45-2026` |
| R | `dadaDeBaja` | Texto (Opcional) | Referencias de documentos que se derogan con la publicación. | `MAN-OP-004 Ver 2.0` |

#### Pestaña B: `DimUsuarios`
Tabla maestra que gobierna el control de acceso basado en roles (RBAC). No se permite el acceso a ninguna cuenta de Google que no esté dada de alta y activa en esta hoja.

| Columna | Nombre de Cabecera | Tipo de Dato | Descripción / Reglas | Ejemplo |
|:---|:---|:---|:---|:---|
| A | `ID_Usuario` | Texto / Número | Clave primaria única del colaborador. | `1` |
| B | `NombreUsuario` | Texto | Nombre y apellido del colaborador de Banco Integral. | `Roberto Sanabria` |
| C | `CorreoUsuario` | Texto (Email) | Correo de Google Workspace institucional verificado. | `j.robertosanabria29@gmail.com` |
| D | `Rol` | Texto (Enum) | Roles del sistema: `SOLICITANTE`, `COORDINADORA`, `ANALISTA`. | `SOLICITANTE` |
| E | `Estado` | Texto (Enum) | Bandera de acceso: `ACTIVO` o `INACTIVO`. | `ACTIVO` |

#### Pestaña C: `LogNotificaciones`
Auditoría técnica inmutable de correos electrónicos despachados por el sistema para resolver controversias y monitorear el acuerdo de nivel de servicio (SLA).

| Columna | Nombre de Cabecera | Tipo de Dato | Descripción | Ejemplo |
|:---|:---|:---|:---|:---|
| A | `idNotificacion` | Texto | Identificador único del evento de notificación. | `NOTIF-1719608552123` |
| B | `idNegocio` | Texto | Relación con la solicitud. | `INI-2026-005` |
| C | `uniqueId` | Texto | UUID de la solicitud. | `sol_89f027b1-91a0` |
| D | `tipo` | Texto (Enum) | `REGISTRO`, `ASIGNACION`, `RECHAZO_DETENIDO`, `PUBLICACION`. | `ASIGNACION` |
| E | `destinatarios` | Texto (CSV) | Lista separada por comas de correos receptores. | `j.robertosanabria@gmail.com, manuel.hernandez@...` |
| F | `asunto` | Texto | Título formal del correo electrónico enviado. | `[Portal Procesos] Analista Técnico Asignado...` |
| G | `contenido` | Texto (Largo) | Cuerpo completo del correo enviado en texto plano. | `Estimado/a, se ha completado...` |
| H | `fecha` | Texto (ISO 8601) | Timestamp exacto de transmisión. | `2026-06-28T14:02:30.000Z` |

---

## 2. SISTEMA DE AUTENTICACIÓN Y CONTROL DE ACCESO (RBAC)

El Portal de la Unidad de Procesos de Banco Integral implementa un flujo de control de acceso riguroso para asegurar que ningún usuario no autorizado pueda visualizar información sensitiva o transicionar el estado de las solicitudes.

```
+------------------+         Token ID        +------------------+
|                  | ──────────────────────> |                  |
|  React Frontend  |                         |  Express Server  |
|  (Google Auth)   | <────────────────────── |    (server.ts)   |
|                  |      Sesión y Rol       |                  |
+------------------+                         +------------------+
                                                       │
                                                       │ Consultar
                                                       ▼
                                             +------------------+
                                             |   Google Sheet   |
                                             |  (DimUsuarios)   |
                                             +------------------+
```

### 2.1 Flujo de Autenticación Completo

1. **Frontend (Google Sign-In / OAuth2):** El usuario hace clic en "Iniciar Sesión con Google" en la pantalla de login del frontend. El SDK de Google en el navegador valida las credenciales institucionales corporativas de Banco Integral (`@integral.com.sv`) y emite un Token ID seguro (`credential`).
2. **Transmisión Segura:** El frontend intercepta el token y lo envía de forma segura al backend de Node.js en las cabeceras de autorización HTTP:
   `Authorization: Bearer <ID_TOKEN>`.
3. **Validación de Identidad en Backend:** El backend (`server.ts`) utiliza `OAuth2Client` de la biblioteca oficial `google-auth-library` para desencriptar y verificar la firma digital del token emitido por Google:
   ```typescript
   import { OAuth2Client } from 'google-auth-library';
   const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

   async function verifyGoogleToken(token: string) {
     const ticket = await client.verifyIdToken({
       idToken: token,
       audience: process.env.GOOGLE_CLIENT_ID,
     });
     const payload = ticket.getPayload();
     if (!payload || !payload.email_verified) {
       throw new Error('Identidad de Google no verificable o correo no verificado.');
     }
     return {
       email: payload.email,
       name: payload.name,
       picture: payload.picture
     };
   }
   ```

---

### 2.2 Pipeline de Autorización en Base de Datos

Una vez verificado el correo electrónico del colaborador, el backend inicia el flujo de autorización dinámico consultando la base de datos para determinar si el usuario es un miembro activo y qué rol le corresponde:

```typescript
// Pipeline de Autorización en Base de Datos
async function authorizeUser(email: string, token: string) {
  // 1. Consultar la pestaña 'DimUsuarios' de la Google Sheet corporativa
  const response = await callGoogleAPI(
    `/v4/spreadsheets/${SPREADSHEET_ID}/values/DimUsuarios!A1:Z500`, 
    'GET', 
    token
  );
  const usuariosList = mapRowsToObjects<any>(response.values || []);

  // 2. Buscar correspondencia exacta con el correo electrónico del colaborador
  const match = usuariosList.find(
    u => String(u.CorreoUsuario).toLowerCase().trim() === email.toLowerCase().trim()
  );

  // 3. Evaluar estado y existencia del colaborador
  if (!match) {
    throw new Error('Colaborador no registrado en la base de datos de accesos DimUsuarios.');
  }

  if (String(match.Estado).toUpperCase() !== 'ACTIVO') {
    throw new Error('Acceso denegado. La cuenta del colaborador se encuentra en estado INACTIVO.');
  }

  // 4. Retornar los detalles del rol del colaborador (RBAC)
  return {
    idUsuario: match.ID_Usuario,
    nombre: match.NombreUsuario,
    correo: match.CorreoUsuario,
    rol: match.Rol as 'SOLICITANTE' | 'COORDINADORA' | 'ANALISTA'
  };
}
```

- **Si el pipeline falla (Error 403 Forbidden):** El backend interrumpe la petición, no genera token de sesión y retorna un error estructurado. El frontend bloquea inmediatamente la interfaz, redirigiendo al colaborador a una pantalla de "Acceso Denegado / No Autorizado".
- **Si el pipeline es exitoso (HTTP 200 OK):** Se emite una firma de sesión segura que el frontend almacena localmente para renderizar condicionalmente los Dashboards dinámicos según el Rol autorizado.

---

## 3. INTEGRACIÓN DEL CICLO DE NOTIFICACIONES POR CORREO

Para evitar la sobrecarga de bandejas de entrada corporativas y asegurar que cada alerta llegue estrictamente a los responsables, la lógica de negocio prohíbe los envíos globales abiertos e implementa disparadores contextuales basados en transiciones de estado en la base de datos.

```
       [Estado: PENDIENTE]
               │
               ▼
      (Notificar Solo a) ──► [COORDINADORAS]
               │
               ├─► [Acción: ASIGNAR (Estado: ASIGNADO)]
               │          │
               │          ▼
               │   (Notificar a) ──► [SOLICITANTE + ANALISTA]
               │
               ├─► [Acción: DETENER (Estado: DETENIDO)]
               │          │
               │          ▼
               │   (Notificar Solo a) ──► [SOLICITANTE]
               │
               └─► [Acción: PUBLICAR (Estado: PUBLICADO)]
                          │
                          ▼
                   (Notificar Solo a) ──► [SOLICITANTE]
```

### 3.1 Reglas de Notificación Estrictas por Fase

El motor del backend intercepta las peticiones de cambio de estado y dispara de forma asíncrona la función de notificación `sendNotification` con los siguientes parámetros parametrizados:

#### 1. Registro / Reingreso de Solicitudes (Transición o Creación a `PENDIENTE`)
- **Filtro de Destinatarios:** Busca en la pestaña `DimUsuarios` a todas las cuentas que tengan la propiedad `Rol: "COORDINADORA"`. No se envía copia a ningún solicitante ni analista.
- **Asunto de Correo:** `[Portal Procesos] Nueva Solicitud PENDIENTE - {idNegocio}`
- **Estructura del Cuerpo:**
  ```text
  Estimado/a Coordinador/a,
  
  Se ha registrado una nueva solicitud (o reingreso corregido) en el portal de la Unidad de Procesos de Banco Integral:
  
  - ID de Negocio: INI-2026-005
  - ID Único: sol_89f027b1-91a0
  - Documento: Manual de Apertura Digital
  - Prioridad: ALTA
  - Solicitante: Roberto Sanabria
  
  Este correo es una notificación dirigida exclusivamente a las Coordinadoras para proceder con la asignación correspondiente del analista técnico.
  ```

#### 2. Asignación de Analista Técnico (Transición a `ASIGNADO`)
- **Filtro de Destinatarios:** Envía el correo conjuntamente a la cuenta del `correoSolicitante` de la iniciativa y a la cuenta del `CorreoUsuario` del Analista designado (resuelto dinámicamente desde `DimUsuarios`).
- **Asunto de Correo:** `[Portal Procesos] Analista Técnico Asignado - {idNegocio}`
- **Estructura del Cuerpo:**
  ```text
  Estimado/a,
  
  Se ha completado la asignación de analista para la solicitud de procesos:
  
  - ID de Negocio: INI-2026-005
  - Documento: Manual de Apertura Digital
  - Analista Designado: Manuel Hernández (manuel.hernandez@integral.com.sv)
  - Solicitante: Roberto Sanabria
  
  Esta notificación se envía de manera conjunta al solicitante y al analista asignado para dar inicio al análisis de calidad procedimental.
  ```

#### 3. Rechazo por No Conformidades (Transición a `DETENIDO`)
- **Filtro de Destinatarios:** Dirigido **únicamente** a la cuenta del `correoSolicitante` de la iniciativa. Se bloquea el envío a los analistas de la Unidad para mantener una línea de comunicación privada y directa.
- **Asunto de Correo:** `[Portal Procesos] Solicitud DETENIDA (No Conformidad) - {idNegocio}`
- **Estructura del Cuerpo:**
  ```text
  Estimado/a Roberto Sanabria,
  
  Le informamos que su solicitud ha sido revisada por la Coordinación y ha sido DETENIDA debido a no conformidades observadas en el control de calidad preliminar.
  
  - ID de Negocio: INI-2026-005
  - Documento: Manual de Apertura Digital
  - Comentario de Revisión/Observaciones:
    "Falta la matriz de riesgos operativos adjunta y mapeo de perfiles de sucursal."
  
  Por favor ingrese al portal, consulte las observaciones y guarde las correcciones para que el proceso regrese automáticamente a evaluación. Esta notificación ha sido enviada únicamente a usted como Solicitante.
  ```

#### 4. Cierre y Publicación Oficial (Transición a `PUBLICADO`)
- **Filtro de Destinatarios:** Dirigido **únicamente** a la cuenta del `correoSolicitante` de la iniciativa.
- **Asunto de Correo:** `[Portal Procesos] ¡PUBLICACIÓN EXITOSA! Documento Oficializado - {idNegocio}`
- **Estructura del Cuerpo:**
  ```text
  Estimado/a Roberto Sanabria,
  
  ¡Nos complace informarle que el documento asociado a su solicitud ha sido formalizado y publicado oficialmente!
  
  - ID de Negocio: INI-2026-005
  - Documento: Manual de Apertura Digital
  - Acuerdo / Acta de Junta Directiva: Acta No. 45-2026
  - Bajas / Derogaciones de versión previa: MAN-OP-004 Ver 2.0
  
  El documento ya se encuentra activo en el sistema institucional. Esta notificación de cierre exitoso se dirige únicamente a usted como Solicitante dueño del trámite.
  ```

---

## 4. MATRIZ DE SEGURIDAD Y RECOMENDACIONES DE IMPLEMENTACIÓN

### 4.1 Matriz de Operaciones Permisibles por Rol (RBAC Matrix)

| Pestaña Google Sheets | Operación | Rol: `GUEST` | Rol: `SOLICITANTE` | Rol: `ANALISTA` | Rol: `COORDINADORA` |
|:---|:---|:---:|:---:|:---:|:---:|
| **`FactSolicitudes`** | Lectura | ❌ Denegado | 👁️ Propias Iniciativas | 👁️ Casos Asignados | 👁️ Historial Completo |
| | Escritura | ❌ Denegado | 📝 Crear e Reingresar | 📝 Completar Ficha | 📝 Cambiar Estados |
| **`DimUsuarios`** | Lectura | ❌ Denegado | ❌ Denegado | ❌ Denegado | 👁️ Ver Colaboradores |
| | Escritura | ❌ Denegado | ❌ Denegado | ❌ Denegado | 📝 Dar de Alta / Baja |
| **`LogNotificaciones`**| Lectura | ❌ Denegado | 👁️ Propias Alertas | 👁️ Alertas de Casos | 👁️ Auditoría Completa |
| | Escritura | ❌ Denegado | ❌ Denegado | ❌ Denegado | ❌ Solo lectura de Logs |

---

### 4.2 Validación y Sanitización Estricta de Datos

Antes de realizar cualquier escritura (`append` o `update`) en Google Sheets, el backend debe asegurar el cumplimiento de la sanitización sintáctica para prevenir inyecciones de código malicioso o errores de formateo:

1. **Expresiones Regulares para Correos Corporativos:**
   ```typescript
   const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@integral\.com\.sv$/;
   // Nota: También se valida j.robertosanabria29@gmail.com exclusivamente para cuentas de prueba pre-aprobadas
   ```
2. **Sanitización de Cadenas de Texto (Prevención de Inyección de Fórmulas):**
   Para evitar ataques donde un usuario ingresa texto que Google Sheets interpreta como fórmula (lo que podría permitir a un atacante robar datos o saltarse controles escribiendo expresiones que comiencen con `=`, `+`, `-`, `@`), el backend antepone un apóstrofe de escape `'` si detecta que la entrada del usuario inicia con caracteres de control de fórmulas:
   ```typescript
   export function sanitizeValueForSheet(val: any): string {
     if (val === undefined || val === null) return '';
     const str = String(val).trim();
     if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
       return `'${str}`; // Fuerza la interpretación exclusiva como texto plano en Google Sheets
     }
     return str;
   }
   ```

---

### 4.3 Límites Críticos de Seguridad

- **No Exposición de Credenciales:** La llave privada de la Cuenta de Servicio (`GOOGLE_PRIVATE_KEY`) jamás debe ser enviada al frontend ni impresa en los mensajes de respuesta del servidor (HTTP Response). Todas las conexiones a Google Sheets API deben ser consumidas y resueltas exclusivamente en la capa de backend de forma interna.
- **Tokens Efímeros:** Los tokens de acceso de OAuth generados durante el inicio de sesión deben transmitirse usando canales cifrados HTTPS y almacenarse únicamente en memoria del lado del cliente o en cookies con bandera `HttpOnly`.

---

## 5. FASE FINAL: ESTRATEGIA DE MIGRACIÓN A GOOGLE APPS SCRIPT

Para convertir el desarrollo local en una aplicación empresarial serverless de coste cero de infraestructura en producción, el sistema será migrado integralmente hacia **Google Apps Script (GAS)**.

```
       ARQUITECTURA DE DESARROLLO                    ARQUITECTURA DE PRODUCCIÓN (GAS)
  +─────────────────────────────────────+         +─────────────────────────────────────+
  |              FRONTEND               |         |               FRONTEND              |
  |         React + Vite + TS           |         |       Vite Bundled (Single HTML)    |
  +─────────────────────────────────────+         +─────────────────────────────────────+
                     │                                               │
               Llamada REST                                    google.script.run
                     ▼                                               ▼
  +─────────────────────────────────────+         +─────────────────────────────────────+
  |              BACKEND                |         |               BACKEND               |
  |        Express (server.ts)          |         |       Google Apps Script (.gs)      |
  +─────────────────────────────────────+         +─────────────────────────────────────+
                     │                                               │
             Google Sheets API v4                            SpreadsheetApp API
                     ▼                                               ▼
  +─────────────────────────────────────+         +─────────────────────────────────────+
  |            BASE DE DATOS            |         |            BASE DE DATOS            |
  |            Google Sheets            |         |            Google Sheets            |
  +─────────────────────────────────────+         +─────────────────────────────────────+
```

### 5.1 Transición del Backend (De Express a Triggers Web)

El servidor Express (`server.ts`) se sustituye por el motor web de Google Apps Script. Las rutas de enrutamiento se mapean a las funciones nativas `doGet()` y `doPost()` de GAS, las cuales reciben y despachan datos interpretando los parámetros de consulta (`e.parameter`):

```javascript
// Código del Archivo Backend: Código.gs
function doGet(e) {
  var action = e.parameter.action;
  
  if (!action) {
    return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle("Unidad de Procesos - Banco Integral")
      .addMetaTag('viewport', 'width=device-width, initial-scale=1')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  
  // Enrutamiento API para solicitudes de datos
  try {
    var responseData;
    if (action === "fetchSolicitudes") {
      responseData = fetchSolicitudesBackend();
    } else if (action === "fetchNotifications") {
      responseData = fetchNotificationsBackend();
    }
    
    return ContentService.createTextOutput(JSON.stringify({ success: true, data: responseData }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var action = e.parameter.action;
    var result;
    
    if (action === "createSolicitud") {
      result = createSolicitudBackend(payload);
    } else if (action === "updateEstado") {
      result = updateEstadoBackend(payload);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ success: true, data: result }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

---

## 5.2 Migración de la Integración con IA (De AI Studio Local a Apps Script)

La clave `GEMINI_API_KEY` almacenada localmente en `.env.local` se migra de manera segura utilizando el gestor de variables del entorno de Google Apps Script (`ScriptProperties`).

#### Configuración de la clave en GAS:
En el editor de Google Apps Script, se ingresa a **Configuración del proyecto > Propiedades del script** y se agrega:  
- Propiedad: `GEMINI_API_KEY`  
- Valor: *<Clave_Emitida_Por_Google_AI_Studio>*

#### Consumo de la API de Gemini mediante `UrlFetchApp`:
Sustituimos el SDK de Node.js por la ejecución nativa REST utilizando el motor de llamadas seguras de Apps Script:

```javascript
// Integración con Gemini AI en Google Apps Script
function askGeminiAI(promptContext) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!apiKey) {
    throw new Error("No se ha configurado la clave GEMINI_API_KEY en las propiedades del script.");
  }

  // Endpoint oficial para llamadas al modelo Gemini Flash
  var url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + apiKey;

  var payload = {
    contents: [{
      parts: [{ text: promptContext }]
    }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 2048,
      responseMimeType: "application/json"
    }
  };

  var options = {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };

  var response = UrlFetchApp.fetch(url, options);
  var responseCode = response.getResponseCode();
  var responseText = response.getContentText();

  if (responseCode !== 200) {
    throw new Error("Error en Gemini API. Código: " + responseCode + ". Respuesta: " + responseText);
  }

  var json = JSON.parse(responseText);
  return json.candidates[0].content.parts[0].text;
}
```

---

### 5.3 Simplificación del Acceso a Datos y Envío de Correo

En Apps Script, ya no se requiere autenticación con cuentas de servicio ni de APIs externas REST para leer la hoja de cálculo o enviar correos electrónicos de Gmail, ya que el entorno corre bajo el perfil del colaborador de Banco Integral que ejecuta el servicio.

#### Transacción Nativa de Datos con `SpreadsheetApp`:
```javascript
// Lectura directa de solicitudes sin latencia de red externa ni cuotas de API externa
function fetchSolicitudesBackend() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("FactSolicitudes");
  var data = sheet.getDataRange().getValues();
  
  if (data.length <= 1) return [];
  
  var headers = data[0];
  var rows = data.slice(1);
  
  return rows.map(function(row) {
    var obj = {};
    headers.forEach(function(header, idx) {
      obj[header] = row[idx];
    });
    return obj;
  });
}
```

#### Despacho de Correo Electrónico Institucional con `MailApp`:
```javascript
// Envío directo bajo el rol institucional del portal
function sendAppsScriptMail(destinatarios, asunto, contenido) {
  try {
    MailApp.sendEmail({
      to: destinatarios.join(","),
      subject: asunto,
      body: contenido,
      name: "Portal de Procesos - Banco Integral"
    });
    return true;
  } catch (err) {
    Logger.log("Error al enviar correo institucional: " + err.message);
    return false;
  }
}
```

---

### 5.4 Estrategia de Despliegue de la Interfaz (Single HTML)

Dado que Google Apps Script requiere que todos los recursos del cliente (HTML, CSS y JS) se sirvan en un único archivo de salida, utilizaremos un plugin de empaquetado integrado en Vite (`vite-plugin-singlefile`) para compilar nuestra aplicación React en un único archivo consolidado `index.html`.

#### 1. Configuración de Vite para Apps Script (`vite.config.ts` en desarrollo):
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: {
    target: 'es2015',
    assetsInlineLimit: 100000000, // Fuerza a meter CSS e imágenes como Base64 inline
    chunkSizeWarningLimit: 100000000,
    cssCodeSplit: false,
    outDir: 'dist'
  }
});
```

#### 2. Carga y Despliegue en Google Apps Script:
Una vez compilado, se copia el contenido del archivo `dist/index.html` y se pega directamente en un archivo de plantilla HTML dentro de Google Apps Script llamado `Index.html`. El controlador nativo del servidor lo renderiza al colaborador usando `HtmlService`:

```javascript
// doGet(): Sirve la SPA construida con React
function doGet(e) {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle("Unidad de Procesos - Banco Integral")
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
```

---

## 6. CRITERIOS DE ÉXITO DE LA ESPECIFICACIÓN

Para dar por concluido el hito de integración técnica y proceder con el desarrollo continuo, se deben validar los siguientes entregables:
1. **Esquema Exacto:** Las columnas y cabeceras de `FactSolicitudes`, `DimUsuarios` y `LogNotificaciones` coinciden letra por letra entre las hojas físicas y los tipos mapeados en el código.
2. **Autenticación Blindada:** Se impide el renderizado de cualquier vista de Dashboard si el email validado por Google no se encuentra en estado `ACTIVO` dentro de `DimUsuarios`.
3. **Flujo de Notificaciones Auditado:** El panel de alertas electrónicas en el Header (icono de campana) refleja con exactitud la historia transaccional, confirmando que cada actor recibe exclusivamente la información que le compete según las reglas del negocio.
4. **Viabilidad de Apps Script:** Se valida que los scripts de conexión, variables de propiedades y empaquetamiento HTML cumplen con las directrices de seguridad de Google Workspace.
