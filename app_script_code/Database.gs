/**
 * PORTAL DE LA UNIDAD DE PROCESOS - BANCO INTEGRAL
 * backend de Persistencia Relacional y Consultas en Google Apps Script (GAS)
 * Archivo: Database.gs
 * 
 * Este archivo contiene las funciones nativas para operar la base de datos relacional
 * de Google Sheets (6 pestañas alineadas con el esquema corporativo de Banco Integral).
 */

/**
 * Mapeador universal de arreglos bidimensionales (filas de Sheets) a objetos JSON.
 * Utiliza la fila 1 como llaves asociativas e incluye el índice real de fila (_rowIndex).
 * 
 * @param {Array<Array<any>>} rows Datos crudos obtenidos de la hoja de cálculo.
 * @return {Array<Object>} Lista de objetos mapeados con llaves asociativas.
 */
function mapRowsToObjects(rows) {
  if (!rows || rows.length === 0) return [];
  var headers = rows[0];
  return rows.slice(1).map(function(row, rIndex) {
    var obj = { _rowIndex: rIndex + 2 }; // Cabecera es fila 1. Datos arrancan en fila 2.
    headers.forEach(function(header, index) {
      obj[header] = row[index] !== undefined ? row[index] : '';
    });
    return obj;
  });
}

/**
 * Consulta unificada relacional en paralelo de FactSolicitudesUP, ArchivosAdjuntos,
 * HistorialEstados y DimUsuarios, resolviendo referencias y emulando el GET transaccional.
 * 
 * @return {Array<Object>} Listado unificado con adjuntos detallados e histórico de estados.
 */
function fetchSolicitudesGAS() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shAdjuntos = ss.getSheetByName("ArchivosAdjuntos");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  var shUsuarios = ss.getSheetByName("DimUsuarios");
  
  if (!shSolicitudes || !shAdjuntos || !shHistorial || !shUsuarios) {
    throw new Error("Error de Integridad: Una o más hojas requeridas (FactSolicitudesUP, ArchivosAdjuntos, HistorialEstados, DimUsuarios) no existen.");
  }
  
  var rawSolicitudes = shSolicitudes.getDataRange().getValues();
  var rawAdjuntos = shAdjuntos.getDataRange().getValues();
  var rawHistorial = shHistorial.getDataRange().getValues();
  var rawUsuarios = shUsuarios.getDataRange().getValues();
  
  var matchSolicitudes = mapRowsToObjects(rawSolicitudes);
  var matchAdjuntos = mapRowsToObjects(rawAdjuntos);
  var matchHistory = mapRowsToObjects(rawHistorial);
  var matchUsuarios = mapRowsToObjects(rawUsuarios);
  
  // Unificación de relaciones
  var resolved = matchSolicitudes.map(function(sol) {
    // Buscar detalles del solicitante
    var userCreator = matchUsuarios.find(function(u) {
      return String(u.ID_Usuario) === String(sol.fk_ID_UsuarioSolicitante);
    });
    
    // Buscar detalles del analista asignado
    var analystJoined = matchUsuarios.find(function(u) {
      return String(u.ID_Usuario) === String(sol.fk_ID_AnalistaAsignado);
    });
    
    // Filtrar archivos adjuntos para este caso compuesto (UniqueID)
    var attachments = matchAdjuntos
      .filter(function(a) {
        return String(a.fk_UniqueID_Solicitud) === String(sol.UniqueID);
      })
      .map(function(a) {
        return {
          id: a.ID_Adjunto,
          name: a.NombreArchivo,
          link: a.LinkArchivo
        };
      });
      
    // Filtrar trazas de cambios de estado (historial de auditoría)
    var traces = matchHistory
      .filter(function(h) {
        return String(h.fk_UniqueID_Solicitud) === String(sol.UniqueID);
      })
      .map(function(h) {
        return {
          id: h.ID_Historial,
          estado: h.EstadoAlcanzado,
          comentario: h.ComentarioRegistrado,
          operador: h.UsuarioAccion || '',
          fecha: h.FechaRegistro
        };
      });
      
    // Mapeo idéntico de campos esperado por el cliente React de Banco Integral
    return {
      _rowIndex: sol._rowIndex,
      id: sol.UniqueID,                        // El cliente mapea id a UniqueID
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
      adjuntos: attachments.map(function(a) { return a.name; }),
      adjuntosDetallados: attachments,
      historial: traces
    };
  });
  
  return resolved;
}

/**
 * Inserción relacional y transaccional de una nueva solicitud de procesos.
 * Genera el identificador compuesto 'UP-XXXX-1' para la iteración inicial.
 * 
 * @param {Object} payload Parámetros estructurados enviados por el solicitante.
 * @return {Object} Respuesta transaccional con identificadores asignados.
 */
function createSolicitudGAS(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shAdjuntos = ss.getSheetByName("ArchivosAdjuntos");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  
  if (!shSolicitudes || !shAdjuntos || !shHistorial) {
    throw new Error("Error de inicialización: Asegurese de contar con las pestañas FactSolicitudesUP, ArchivosAdjuntos e HistorialEstados.");
  }
  
  // Validaciones de negocio
  if (!payload.nombreDocumento || !payload.prioridad || !payload.fk_ID_UsuarioSolicitante) {
    throw new Error('Validación fallida: nombreDocumento, prioridad y fk_ID_UsuarioSolicitante son requeridos.');
  }
  
  // Generación aleatoria única de código de solicitud de negocio (UP-XXXX)
  var numericCode = Math.floor(1000 + Math.random() * 9000);
  var idNegocio = "UP-" + numericCode;
  var uniqueRowId = idNegocio + "-1"; // Primera iteración siempre inicia con sufijo -1
  
  var nowIso = new Date().toISOString();
  
  // 1. Guardar archivos cargados directamente en Google Drive y enlazarlos
  var attachmentRecords = [];
  var rawAdjuntosData = shAdjuntos.getDataRange().getValues();
  var latestAdjId = rawAdjuntosData.length - 1;
  if (latestAdjId < 0) latestAdjId = 0;
  
  // Si se envían archivos en Base64 para guardarse directamente en Drive
  if (payload.files && payload.files.length > 0) {
    payload.files.forEach(function(file) {
      try {
        var byteCharacters = Utilities.base64Decode(file.base64Data);
        var blob = Utilities.newBlob(byteCharacters, file.mimeType, file.originalname);
        
        // Carpeta exclusiva en Google Drive para resguardar adjuntos
        var folder = getOrCreateFolder("Portal_Solicitudes_UP_Adjuntos");
        var driveFile = folder.createFile(blob);
        driveFile.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
        var driveLink = driveFile.getUrl();
        
        latestAdjId++;
        attachmentRecords.push([
          String(latestAdjId),
          uniqueRowId,
          file.originalname,
          driveLink
        ]);
      } catch (e) {
        Logger.log("Error al cargar adjunto a Drive: " + e.toString());
      }
    });
  } else if (payload.attachmentsPredefined && payload.attachmentsPredefined.length > 0) {
    // Si ya se enviaron links creados en el cliente
    payload.attachmentsPredefined.forEach(function(att) {
      latestAdjId++;
      attachmentRecords.push([
        String(latestAdjId),
        uniqueRowId,
        att.name,
        att.link
      ]);
    });
  }
  
  if (attachmentRecords.length > 0) {
    shAdjuntos.getRange(shAdjuntos.getLastRow() + 1, 1, attachmentRecords.length, 4).setValues(attachmentRecords);
  }
  
  // 2. Insertar el registro maestro transaccional en FactSolicitudesUP
  var rowData = [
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
    'PENDIENTE',                               // Estado inicial
    '',                                        // fk_ID_AnalistaAsignado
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
  
  shSolicitudes.appendRow(rowData);
  
  // 3. Escribir primer hito de auditoría en HistorialEstados
  var rawHistorialData = shHistorial.getDataRange().getValues();
  var nextHistId = rawHistorialData.length;
  if (nextHistId < 1) nextHistId = 1;
  
  var histRow = [
    String(nextHistId),
    uniqueRowId,
    'PENDIENTE',
    'Solicitud de procesos registrada en el portal institucional',
    payload.solicitanteNombre || 'Solicitante',
    nowIso
  ];
  
  shHistorial.appendRow(histRow);
  
  // Despachar alerta de registro a coordinadoras
  sendEmailNotificationGAS('REGISTRO', idNegocio, uniqueRowId, {
    solicitanteId: payload.fk_ID_UsuarioSolicitante,
    nombreDocumento: payload.nombreDocumento,
    prioridad: payload.prioridad
  });
  
  return {
    success: true,
    idNegocio: idNegocio,
    uniqueId: uniqueRowId,
    state: 'PENDIENTE'
  };
}

/**
 * Procesa la corrección e ingreso de una solicitud rechazada (reingreso).
 * Calcula el siguiente consecutivo de iteración compuesta (ej: UP-XXXX-2),
 * clona enlaces de archivos de la iteración previa y asienta el log de auditoría.
 * 
 * @param {Object} payload Datos de corrección del solicitante y referencia anterior.
 * @return {Object} Respuesta con el nuevo identificador compuesto de iteración.
 */
function corregirSolicitudGAS(payload) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shAdjuntos = ss.getSheetByName("ArchivosAdjuntos");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  
  if (!shSolicitudes || !shAdjuntos || !shHistorial) {
    throw new Error("Error de inicialización: Asegurese de contar con las pestañas FactSolicitudesUP, ArchivosAdjuntos e HistorialEstados.");
  }
  
  var oldUniqueId = payload.oldUniqueId;
  var idNegocio = payload.idNegocio;
  
  if (!oldUniqueId || !idNegocio) {
    throw new Error('Validación fallida: Se requiere oldUniqueId e idNegocio para ejecutar la corrección.');
  }
  
  var nowIso = new Date().toISOString();
  
  // 1. Extraer el consecutivo de iteración y sumar 1
  var parts = oldUniqueId.split('-');
  var prevIteration = parseInt(parts[parts.length - 1], 10) || 1;
  var nextIteration = prevIteration + 1;
  var newUniqueId = idNegocio + "-" + nextIteration;
  
  // 2. Insertar el nuevo caso de iteración en FactSolicitudesUP
  var rowData = [
    newUniqueId,                               // UniqueID
    idNegocio,                                 // ID_Solicitud
    String(payload.fk_ID_UsuarioSolicitante),  // fk_ID_UsuarioSolicitante
    payload.prioridad || 'MEDIA',              // Prioridad
    payload.clasificacion || 'ACTUALIZACIÓN DE DOCUMENTO',
    payload.detalle || '',
    payload.nombreDocumento,
    payload.nombreIniciativa || '',
    payload.descripcionIniciativa || '',
    payload.tipoDocumento || '06-MANUAL',
    payload.codigoDocumento || 'SOP',
    payload.versionDocumento || ('V0' + nextIteration),
    'PENDIENTE',                               // Reingresa con estado PENDIENTE
    '',                                        // fk_ID_AnalistaAsignado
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
  
  shSolicitudes.appendRow(rowData);
  
  // 3. Clonar registros de adjuntos de la iteración previa en la pestaña de adjuntos y guardar nuevos archivos
  var rawAdjuntosData = shAdjuntos.getDataRange().getValues();
  var adjRows = mapRowsToObjects(rawAdjuntosData);
  var oldAttachments = adjRows.filter(function(a) {
    return String(a.fk_UniqueID_Solicitud) === String(oldUniqueId);
  });
  
  var attachmentRecords = [];
  var latestAdjId = rawAdjuntosData.length;
  if (latestAdjId < 1) latestAdjId = 1;
  
  if (oldAttachments.length > 0) {
    oldAttachments.forEach(function(a) {
      attachmentRecords.push([
        String(latestAdjId),
        newUniqueId,
        a.NombreArchivo,
        a.LinkArchivo
      ]);
      latestAdjId++;
    });
  }
  
  // Procesar nuevos archivos adjuntos subidos en la corrección
  if (payload.files && payload.files.length > 0) {
    payload.files.forEach(function(file) {
      try {
        var byteCharacters = Utilities.base64Decode(file.base64Data);
        var blob = Utilities.newBlob(byteCharacters, file.mimeType, file.originalname);
        
        var folder = getOrCreateFolder("Portal_Solicitudes_UP_Adjuntos");
        var driveFile = folder.createFile(blob);
        driveFile.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
        var driveLink = driveFile.getUrl();
        
        attachmentRecords.push([
          String(latestAdjId),
          newUniqueId,
          file.originalname,
          driveLink
        ]);
        latestAdjId++;
      } catch (e) {
        Logger.log("Error al cargar adjunto corregido a Drive: " + e.toString());
      }
    });
  }
  
  if (attachmentRecords.length > 0) {
    shAdjuntos.getRange(shAdjuntos.getLastRow() + 1, 1, attachmentRecords.length, 4).setValues(attachmentRecords);
  }
  
  // 4. Registrar log del reingreso en el Historial de Estados para auditoría
  var rawHistorialData = shHistorial.getDataRange().getValues();
  var nextHistId = rawHistorialData.length;
  if (nextHistId < 1) nextHistId = 1;
  
  var histRow = [
    String(nextHistId),
    newUniqueId,
    'PENDIENTE',
    "Solicitud corregida y reingresada bajo el ID de negocio " + idNegocio + " (Iteración " + nextIteration + "). Comentario: " + (payload.comentariosAdicionales || 'Reingreso de calidad por el solicitante.'),
    payload.solicitanteNombre || 'Solicitante',
    nowIso
  ];
  
  shHistorial.appendRow(histRow);
  
  // Despachar alerta de registro a coordinadoras
  sendEmailNotificationGAS('REGISTRO', idNegocio, newUniqueId, {
    solicitanteId: payload.fk_ID_UsuarioSolicitante,
    nombreDocumento: payload.nombreDocumento,
    prioridad: payload.prioridad
  });
  
  return {
    success: true,
    newUniqueId: newUniqueId,
    state: 'PENDIENTE'
  };
}

/**
 * Consulta y unifica catálogos estáticos de DimGerencias, DimAreas y DimUsuarios
 * utilizando CacheService de Google Apps Script por un periodo de 10 minutos.
 * 
 * @return {Object} Payload de catálogos maestras.
 */
function getCachedCatalogs() {
  var cache = CacheService.getScriptCache();
  var cachedKey = "portal_catalogs_v2";
  var cachedData = cache.get(cachedKey);
  
  if (cachedData) {
    try {
      var parsed = JSON.parse(cachedData);
      parsed.cached = true;
      return parsed;
    } catch (e) {
      Logger.log("Error al parsear caché: " + e.toString());
    }
  }
  
  // Carga fría directa desde Sheets si no hay caché
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shGerencias = ss.getSheetByName("DimGerencias");
  var shAreas = ss.getSheetByName("DimAreas");
  var shUsuarios = ss.getSheetByName("DimUsuarios");
  
  if (!shGerencias || !shAreas || !shUsuarios) {
    throw new Error("Error de Integridad: Falta pestaña de catálogos estáticos (DimGerencias, DimAreas, DimUsuarios).");
  }
  
  var gerencias = mapRowsToObjects(shGerencias.getDataRange().getValues());
  var areas = mapRowsToObjects(shAreas.getDataRange().getValues());
  var usuarios = mapRowsToObjects(shUsuarios.getDataRange().getValues());
  
  var catalogData = {
    gerencias: gerencias,
    areas: areas,
    usuarios: usuarios,
    cached: false
  };
  
  // Guardar en la caché por 10 minutos (600 segundos)
  try {
    cache.put(cachedKey, JSON.stringify(catalogData), 600);
  } catch (e) {
    Logger.log("Error al escribir caché: " + e.toString());
  }
  
  return catalogData;
}

/**
 * Remueve los catálogos estáticos de la caché de Apps Script.
 * Utilizar cuando se actualicen gerencias, áreas o usuarios.
 */
function clearCatalogCache() {
  var cache = CacheService.getScriptCache();
  cache.remove("portal_catalogs_v2");
}

/**
 * Función auxiliar para obtener o crear una carpeta en Google Drive.
 * 
 * @param {string} folderName Nombre de la carpeta requerida.
 * @return {Folder} Referencia a la carpeta de DriveApp.
 */
function getOrCreateFolder(folderName) {
  var folders = DriveApp.getFoldersByName(folderName);
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return DriveApp.createFolder(folderName);
  }
}

/**
 * Evalúa una solicitud (Asignación o Revisión) de forma transaccional.
 * Actualiza la fila en FactSolicitudesUP y agrega la traza en HistorialEstados.
 * 
 * @param {Object} params Parámetros de la revisión/asignación.
 * @return {Object} Estado de éxito y el nuevo estado alcanzado.
 */
function evaluarSolicitudGAS(params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  
  if (!shSolicitudes || !shHistorial) {
    throw new Error("Pestañas requeridas no encontradas.");
  }
  
  var targetRow = parseInt(params.rowIndex, 10);
  if (!targetRow || targetRow < 2) {
    throw new Error("Row index inválido.");
  }
  
  // Leer fila actual
  var range = shSolicitudes.getRange(targetRow, 1, 1, 25);
  var curVal = range.getValues()[0];
  
  if (!curVal || curVal.length === 0 || curVal[0] !== params.uniqueId) {
    throw new Error("Error de Integridad: La fila indicada no coincide con el UniqueID.");
  }
  
  var newState = curVal[12]; // Default state
  var resCorrecta = curVal[14];
  var resComentario = curVal[15];
  var analistaIdx = curVal[13];
  
  if (params.action === 'ASIGNAR') {
    newState = 'ASIGNADO';
    analistaIdx = String(params.fk_ID_AnalistaAsignado);
  } else if (params.action === 'REVISAR') {
    resCorrecta = params.solicitudCorrecta || 'SI';
    resComentario = params.comentario || '';
    if (resCorrecta === 'NO') {
      newState = 'DETENIDO';
    } else {
      newState = 'FINALIZADO';
    }
  }
  
  var nowIso = new Date().toISOString();
  
  curVal[12] = newState; // EstadoSolicitud
  curVal[13] = analistaIdx; // Analista
  curVal[14] = resCorrecta; // SolicitudCorrecta
  curVal[15] = resComentario; // SolicitudComentario
  curVal[22] = nowIso; // FechaModificacion
  
  range.setValues([curVal]);
  
  // Escribir log en HistorialEstados
  var rawHistorialData = shHistorial.getDataRange().getValues();
  var nextHistId = rawHistorialData.length;
  if (nextHistId < 1) nextHistId = 1;
  
  var histRow = [
    String(nextHistId),
    params.uniqueId,
    newState,
    params.action === 'ASIGNAR' ? "Asignación de analista completada." : "Veredicto de conformidad coordinado: " + resCorrecta + ". Comentarios: " + resComentario,
    params.operador || 'Coordinadora',
    nowIso
  ];
  shHistorial.appendRow(histRow);
  
  // Despachar alertas si corresponde
  if (params.action === 'ASIGNAR') {
    sendEmailNotificationGAS('ASIGNACION', curVal[1], params.uniqueId, {
      solicitanteId: curVal[2],
      analistaId: analistaIdx,
      nombreDocumento: curVal[6]
    });
  } else if (params.action === 'REVISAR' && newState === 'DETENIDO') {
    sendEmailNotificationGAS('RECHAZO_DETENIDO', curVal[1], params.uniqueId, {
      solicitanteId: curVal[2],
      nombreDocumento: curVal[6],
      comentario: resComentario
    });
  }
  
  return { success: true, state: newState };
}

/**
 * Registra la ficha técnica y documentación de un analista.
 * 
 * @param {Object} params Parámetros de publicación técnica.
 * @return {Object} Estado de éxito y el nuevo estado alcanzado.
 */
function publicarAnalistaGAS(params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  
  if (!shSolicitudes || !shHistorial) {
    throw new Error("Pestañas requeridas no encontradas.");
  }
  
  var targetRow = parseInt(params.rowIndex, 10);
  if (!targetRow || targetRow < 2) {
    throw new Error("Row index inválido.");
  }
  
  var range = shSolicitudes.getRange(targetRow, 1, 1, 25);
  var curVal = range.getValues()[0];
  
  if (!curVal || curVal.length === 0 || curVal[0] !== params.uniqueId) {
    throw new Error("Error de Integridad: La fila indicada no coincide con el UniqueID.");
  }
  
  var nowIso = new Date().toISOString();
  
  curVal[12] = 'PUBLICACION_PENDIENTE'; // EstadoSolicitud
  curVal[16] = params.comentariosAnalista || ''; // ComentarioAnalista
  curVal[17] = params.linkGestionDocumental || ''; // LinkGestionDocumental
  curVal[18] = params.linkUPS || ''; // LinkUPS
  curVal[10] = params.codigoDocumento || curVal[10]; // CodigoDocumento
  curVal[11] = params.versionDocumento || curVal[11]; // VersionDocumento
  curVal[22] = nowIso; // FechaModificacion
  curVal[23] = params.fechaAutorizacion || nowIso; // FechaAutorizacion
  
  range.setValues([curVal]);
  
  // Guardar historial
  var rawHistorialData = shHistorial.getDataRange().getValues();
  var nextHistId = rawHistorialData.length;
  if (nextHistId < 1) nextHistId = 1;
  
  var histRow = [
    String(nextHistId),
    params.uniqueId,
    'PUBLICACION_PENDIENTE',
    "Ficha técnica documentada por el analista en la matriz para revisión general.",
    params.operador || 'Analista',
    nowIso
  ];
  shHistorial.appendRow(histRow);
  
  return { success: true, state: 'PUBLICACION_PENDIENTE' };
}

/**
 * Cierra formalmente la solicitud y pasa el estado a PUBLICADO.
 * 
 * @param {Object} params Parámetros de cierre formal.
 * @return {Object} Estado de éxito y el nuevo estado alcanzado.
 */
function cierreFormalGAS(params) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var shSolicitudes = ss.getSheetByName("FactSolicitudesUP");
  var shHistorial = ss.getSheetByName("HistorialEstados");
  
  if (!shSolicitudes || !shHistorial) {
    throw new Error("Pestañas requeridas no encontradas.");
  }
  
  var targetRow = parseInt(params.rowIndex, 10);
  if (!targetRow || targetRow < 2) {
    throw new Error("Row index inválido.");
  }
  
  var range = shSolicitudes.getRange(targetRow, 1, 1, 25);
  var curVal = range.getValues()[0];
  
  if (!curVal || curVal.length === 0 || curVal[0] !== params.uniqueId) {
    throw new Error("Error de Integridad: La fila indicada no coincide con el UniqueID.");
  }
  
  var nowIso = new Date().toISOString();
  
  curVal[12] = 'PUBLICADO'; // EstadoSolicitud
  curVal[19] = params.jdDocumento || 'N/A'; // JD_Documento
  curVal[20] = params.dadaDeBaja || 'N/A'; // DadaDeBaja
  curVal[22] = nowIso; // FechaModificacion
  curVal[24] = nowIso; // FechaPublicacion
  
  range.setValues([curVal]);
  
  // Guardar historial
  var rawHistorialData = shHistorial.getDataRange().getValues();
  var nextHistId = rawHistorialData.length;
  if (nextHistId < 1) nextHistId = 1;
  
  var histRow = [
    String(nextHistId),
    params.uniqueId,
    'PUBLICADO',
    "Cierre formal y pase oficial a producción. Acuerdo JD: " + params.jdDocumento + ". Bajas asociadas: " + params.dadaDeBaja,
    params.operador || 'Coordinadora',
    nowIso
  ];
  shHistorial.appendRow(histRow);
  
  // Notificar por correo
  sendEmailNotificationGAS('PUBLICACION', curVal[1], params.uniqueId, {
    solicitanteId: curVal[2],
    nombreDocumento: curVal[6],
    jdDocumento: params.jdDocumento,
    dadaDeBaja: params.dadaDeBaja
  });
  
  return { success: true, state: 'PUBLICADO' };
}
