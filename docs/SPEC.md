# ESPECIFICACIÓN TÉCNICA Y FUNCIONAL CONSOLIDADA
## PORTAL DE LA UNIDAD DE PROCESOS (PUP) - BANCO INTEGRAL

Este documento consolida la arquitectura de datos, el flujo de usuario secuencial, las reglas de negocio implementadas y la hoja de ruta técnica para el Portal de la Unidad de Procesos (PUP) de Banco Integral. El sistema está diseñado para realizar la gestión documental y canalizar de manera eficiente las solicitudes que las áreas realizan a la Unidad de Procesos.

---

## 1. Funcionalidades Implementadas (Origen: Transcripts)

Esta sección consolida el flujo operativo del front-end, el subflujo de publicación, las reglas de negocio y el modelo de datos inicial que se definieron y ejecutaron directamente a partir de las especificaciones de negocio conversacionales.

### 1.1 Control de Acceso y Roles del Sistema
El ingreso a la plataforma se realiza mediante una pantalla de **Login** integrada que no requiere introducir credenciales manualmente, sino que valida la sesión **directamente a través de la cuenta de Gmail corporativa** del usuario.
El sistema cruza el correo electrónico de entrada con una tabla maestra de usuarios para autorizar el acceso y asignar de forma automática las vistas correspondientes:

1. **Solicitante:** Acceso exclusivo al menú de solicitante. Solo visualiza y gestiona sus propias peticiones inhabilitando el acceso a registros de terceros.
2. **Analista:** Acceso al menú de solicitante y al panel de analista.
3. **Coordinador / Coordinadora:** Acceso total a los menús de solicitante, analista y coordinadora, permitiéndole operar en cualquiera de los roles según la demanda operacional.
4. **Admin (Administrador):** Usuario técnico encargado del soporte y desarrollo de la aplicación.

### 1.2 Ciclo de Vida de una Solicitud (Estados del Autómata)
El trámite de gestión documental y soporte a iniciativas progresa secuencialmente a través de los siguientes estados lógicos:
* **Pendiente por asignar:** Estado inicial al guardar una nueva solicitud.
* **Asignado:** La Coordinación asigna la solicitud a un analista de calidad específico.
* **En proceso:** El analista inicia el trabajo técnico o rediseño procedimental.
* **En revisión:** El analista envía una propuesta formal y espera el feedback del solicitante.
* **Detenido:** Se frena la solicitud por falta de información o inconsistencias de formato, retornándola al solicitante para corrección.
* **Finalizado:** El análisis y diseño técnico del analista ha concluido con la aprobación del área.
* **Publicación pendiente:** Aplica a flujos documentales. El analista registra los enlaces y códigos para la aprobación final de la Coordinación.
* **Publicado / Cerrado:** Visto bueno final de la Coordinación. El registro se congela y pasa al histórico.

### 1.3 Flujo Secuencial del Solicitante
* **Visualización de Tabla General (P1):** Al ingresar, el solicitante ve una tabla con sus trámites que incluye: **ID**, **Clasificación**, **Nombre del documento**, **Analista asignado** (o *"Sin analista asignado"*), **Estado**, **Fechas** (Creación y modificación condensadas en una sola columna) y un botón de **Acciones (Ver detalles)**. Cuenta con filtros rápidos por Gerencia o Área.
* **Asistente de Creación de Solicitudes (Paso a Paso):**
  * **Paso 1: Datos de la Solicitud:**
    * **Gerencia y Área Solicitante:** Campos obligatorios autocompletados y bloqueados, cruzando la sesión del usuario con el catálogo de Recursos Humanos.
    * **Clasificación de la Solicitud:** Menú desplegable con las opciones: *Actualizaciones de documentos*, *Actualizaciones de plan anual*, *Apoyos en iniciativas*, *Creaciones de nuevos documentos* y *Documentos para reguladores*.
    * **Detalle Específico:** Menú condicional que varía según la clasificación seleccionada:
      * *Actualización de documento / Plan anual* $\rightarrow$ "Envío a revisión" o "Solicitud de documento editable".
      * *Apoyo a iniciativa* $\rightarrow$ "Análisis de impacto" o "Participación de recurso".
      * *Creación de nuevo documento* $\rightarrow$ "Gestión de calidad" o "Participación de recurso".
      * *Documentos para reguladores* $\rightarrow$ Selecciona automáticamente "Solicitudes de documento".
  * **Paso 2: Completar Campos Dinámicos:**
    Si selecciona una clasificación documental (por ejemplo, *Actualización de documento*), se solicitan dinámicamente:
    * Nombre del documento.
    * Tipo de documento (Procedimiento, política, manual, norma, etc.).
    * Toggle/Botón para archivos adjuntos: Si se marca "Sí", se despliega el cargador de archivos; si se marca "No", el campo permanece oculto.
    * Información o comentarios adicionales.
  * **Acción de Registro:** El usuario dispone del botón **"Guardar"** para registrar la solicitud, o **"Limpiar campos"** para reiniciar el formulario.

### 1.4 Flujo Secuencial de la Coordinadora
Al recibir una nueva solicitud, se despacha una notificación por correo. Al entrar al menú, la coordinadora dispone de dos bandejas:
* **A. Solicitudes a Asignar (P4):**
  * Muestra los requerimientos pendientes en una tabla con ID, solicitante, gerencia, área, clasificación, detalles y fecha de creación.
  * Cuenta con filtros por gerencia, área, clasificación y un filtro de **Antigüedad por días** (ej. ingresar "90" para listar solicitudes con 90 o más días de creación).
  * Cada fila cuenta con el botón **"Evaluar y asignar"**.
  * **Pantalla de Evaluación y Asignación (P5):** Panel dividido (Derecha: detalles de la solicitud de lectura obligatoria; Izquierda: panel de acciones). Tras habilitar edición, la coordinadora responde a: **¿La solicitud es correcta?**
    * **Si selecciona NO:** El sistema obliga a registrar comentarios de rechazo. Al guardar, el estado cambia a **Detenido** y notifica al solicitante.
      * *Subflujo de Corrección:* El solicitante ve la alerta, ingresa al portal (donde se le habilita temporalmente un botón de edición en su registro), ajusta los campos sin cambiar el ID original y vuelve a enviar. El estado regresa a *Pendiente por asignar*.
    * **Si selecciona SÍ:** Se habilitan comentarios opcionales y la asignación del analista en un dropdown. Al elegirlo, se muestra su correo automáticamente (no editable). Al hacer clic en **"Guardar cambios"**, se cambia el estado a **Asignado** y se notifica conjuntamente al solicitante y al analista.
* **B. Revisar Solicitudes Internas (Validación de Publicación):** Dashboard de aprobación final de fichas de publicación registradas por el analista (Ver sección 1.6).

### 1.5 Flujo Secuencial del Analista
El analista recibe una alerta por correo e ingresa a su menú compuesto por tres secciones:
* **A. Estado de Solicitudes (P7):**
  * Tabla general con ID, nombre del documento, clasificación, analista asignado, origen (gerencia y área concatenadas), fechas y estado.
  * Por defecto se filtra por el analista activo y se ordena de la solicitud más antigua a la más reciente (ascendente por antigüedad). Se puede invertir haciendo clic en la cabecera. La coordinadora puede ingresar y quitar el filtro para auditar el estado de todo el equipo de analistas.
* **B. Gestión de Solicitudes (P9):**
  * El analista abre "Ver detalles", habilita edición y actualiza el estado del flujo:
    * **En proceso:** Inicia el desarrollo documental. Si detecta inconsistencias no vistas por la coordinadora, cambia el estado a **Detenido** agregando comentarios para la corrección del solicitante.
    * **En revisión:** Envía la propuesta por correo al solicitante. Si recibe observaciones, regresa a *En proceso*.
    * **Finalizado:** Documentación aprobada por el área. Al guardar, el registro se mueve automáticamente a la sección de **Solicitudes finalizadas (P8)**.

### 1.6 Subflujo de Publicación (P10)
Exclusivo para clasificaciones documentales (*Actualización de documento*, *Actualización de plan anual* o *Creación de nuevo documento*). Con el requerimiento en estado *Finalizado*, se habilita una fase obligatoria en la sección de **"Ingresar solicitudes internas"**, donde el analista completa el formulario de indexación:

| Campo | Componente / Regla |
| :--- | :--- |
| **Selección de Solicitud** | Dropdown de solicitudes finalizadas asignadas. |
| **Tipo de documento** | Precargado desde la solicitud (editable para corrección). |
| **ID de referencia** | ID de solicitud original (auto-llenado y bloqueado). |
| **Código de documento** | Campo de texto (Código técnico institucional). |
| **Nombre del documento** | Nombre oficial final del archivo. |
| **Versión** | Consecutivo de la versión activa (Ej: `V01`). |
| **Código Nomenclatura Generado** | Auto-generado (no editable): Concatenación de [Código + Nombre + Versión]. |
| **Fechas** | Selectores obligatorios de *Fecha de autorización* y *Fecha de publicación*. |
| **Junta Directiva Documento** | Dropdown con opciones: *Sí*, *No*, *N/A*. |
| **Dar de baja versión anterior** | Dropdown con opciones: *Sí (dar de baja versión antigua)*, *No (coexisten)*, *No aplica*. |
| **Link Gestión Documental** | URL permanente al PDF en el repositorio central del banco. |
| **Link UPS** | URL al editable en la carpeta de trabajo interna de la Unidad de Procesos. |
| **Comentarios** | Observaciones del analista dirigidas a la coordinadora. |

Al guardar, el registro cambia a **Publicación pendiente** y se transfiere a la bandeja de revisión de la coordinadora.

### 1.7 Cierre y Aprobación Final
La coordinadora ingresa a **"Revisar solicitudes internas"** (Pestaña de publicaciones pendientes). Abre los detalles de la publicación y en el panel izquierdo dictamina:
* **Aprobado - SÍ:** Los datos y enlaces son correctos. La solicitud cambia a **Publicado/Cerrado** (se archiva en el histórico) y se envía una alerta de cierre exitoso al solicitante con el acuerdo de Junta Directiva y bajas asociadas.
* **Aprobado - NO:** Devuelve la ficha al analista con comentarios detallados para que aplique correcciones en "Ingresar solicitudes internas".

### 1.8 Persistencia y Modelo de Datos Relacional Inicial
Se seleccionó **Google Sheets** como base de datos por el volumen anual de solicitudes. Se diseñó el esquema con las siguientes entidades:

```mermaid
erDiagram
    DimGerencias ||--o{ DimAreas : "contiene"
    DimAreas ||--o{ DimUsuarios : "pertenece"
    DimUsuarios ||--o{ FactSolicitudesUP : "crea (Solicitante)"
    DimUsuarios ||--o{ FactSolicitudesUP : "gestiona (Analista)"
    FactSolicitudesUP ||--o{ ArchivosAdjuntos : "posee"

    DimGerencias {
        int ID_Gerencia PK
        string Nombre_Gerencia
        string Correo_Gerente
    }
    DimAreas {
        int ID_Area PK
        string Nombre_Area
        int ID_Gerencia FK
    }
    DimUsuarios {
        int ID_Usuario PK
        string Nombre_Usuario
        string Correo_Usuario UK
        string Rol
        int ID_Area FK
    }
    Fact_Solicitudes_UP {
        string ID_Solicitud
        string Unique_ID PK "ID_Solicitud + Correlativo iteración"
        int fk_ID_UsuarioSolicitante FK
        string Prioridad
        string ClasificacionSolicitud
        string DetalleSolicitud
        string NombreDocumento
        string NombreIniciativa
        string DescripcionIniciativa
        string TipoDocumento
        string CodigoDocumento
        string VersionDocumento
        string EstadoSolicitud
        int fk_ID_AnalistaAsignado FK
        string SolicitudCorrecta
        string SolicitudComentario
        string ComentarioAnalista
        string LinkGestionDocumental
        string LinkUPS
        string JD_Documento
        string DadaDeBaja
        string FechaCreacion
        string FechaModificacion
        string FechaAutorizacion
        string FechaPublicacion
    }
    ArchivosAdjuntos {
        int ID_Adjunto PK
        string fk_UniqueID_Solicitud FK
        string NombreArchivo
        string LinkArchivo
    }
```

* **Lógica del Unique_ID (Iteraciones):** El `UniqueID` se compone concatenando el `ID_Solicitud` con el correlativo de la iteración (ej: `UP-511-1`, `UP-511-2`). Esto permite guardar un histórico completo de cada cambio de estado, comentarios y archivos en lugar de sobreescribir la fila, facilitando auditorías y análisis de rendimiento de procesos.

---

## 2. Funcionalidades Adicionales Implementadas (Origen: Notas de Desarrollo Actual)

Esta sección detalla las características técnicas y componentes de arquitectura implementados en la aplicación real dentro del ecosistema de Google Workspace, que no formaban parte de las discusiones de negocio de los transcripts.

### 2.1 Despliegue e Integración Serverless (Google Apps Script WebApp)
Se descartaron las opciones de contenedores e infraestructura en la nube dedicada. La aplicación se ejecuta de forma serverless en el ecosistema de Google Workspace:
* **Compilación Monolítica Single-File:** El frontend construido en React 18, TypeScript y Tailwind CSS se compila mediante Vite y el plugin `vite-plugin-singlefile` en un único archivo HTML (`index_compilado_gas.html`) de ~440 KB que incluye estilos, scripts e iconografía inline.
* **Alojamiento en Google Apps Script:** El archivo compilado se inserta como `index.html` en el editor de Apps Script. El backend se compone de archivos de script `.gs` nativos.
* **Punto de Entrada Web App:** La función `doGet(e)` en `WebApp.gs` sirve el archivo `index.html` configurando el viewport móvil responsivo e inyectando `HtmlService.XFrameOptionsMode.ALLOWALL` para su renderizado sin restricciones dentro de la intranet institucional.
* **Comunicación RPC Sin Latencia:** El frontend se conecta con el backend de Sheets mediante llamadas nativas asíncronas `google.script.run` envueltas en `Promises` de JavaScript para no bloquear el hilo de renderizado de React.

### 2.2 Seguridad en Google Drive (Permisos de Adjuntos)
Para proteger la confidencialidad documental de Banco Integral, la lógica de carga de adjuntos en `Database.gs` fue configurada para que los archivos cargados se guarden en una carpeta central de Drive (`Portal_Solicitudes_UP_Adjuntos`) y se modifique su nivel de acceso de forma inmediata a **exclusivo para usuarios del dominio**:
```javascript
driveFile.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
```
Esto evita la filtración de propuestas y borradores fuera de la intranet del banco.

### 2.3 Middleware de Caché para Tablas Maestras
Para minimizar la latencia de lectura de las hojas estáticas de catálogos (`DimGerencias`, `DimAreas` y `DimUsuarios`) y evitar rebasar las cuotas límites de lectura de Google Sheets, se implementó un sistema de caché de Apps Script en `Database.gs`:
* **Caché de Script de 10 Minutos:** Al solicitar el catálogo de usuarios o realizar autenticaciones, la función `getCachedCatalogs()` intenta recuperar la información de `CacheService.getScriptCache()`. Si no existe (cache miss), realiza la lectura física del Sheet y almacena el resultado serializado por 600 segundos.
* **Invalidación Dinámica:** Se dispone de la función `clearCatalogCache()` para purgar la memoria caché cuando ocurran actualizaciones de personal en la hoja `DimUsuarios`.

### 2.4 Control de Acceso Riguroso en Frontend (RBAC Guard)
Se implementó un estado de validación `authorizedRole` en `App.tsx` que interactúa con el componente de Login y los dashboards:
* **Filtros en el selector de roles:** El componente `RoleSelector` evalúa el rol verificado del usuario:
  * `ADMIN` o `COORDINADORA` $\rightarrow$ Visualiza las tarjetas de Solicitante, Analista y Coordinadora.
  * `ANALISTA` $\rightarrow$ Visualiza únicamente las tarjetas de Solicitante y Analista.
  * `SOLICITANTE` $\rightarrow$ El sistema detecta su rol único, **omite la pantalla de selección de roles (RoleSelector) automáticamente** y lo redirige directamente al Dashboard de Solicitante.
* **Bloqueo de Navegación Lateral:** Para usuarios con rol estricto de `SOLICITANTE`, se oculta el botón flotante "Roles de Entrada" y el icono de "Home" en el `Header`, asegurando que no puedan forzar el acceso a paneles administrativos.

### 2.5 Tabla de Auditoría Inmutable de Estados (`HistorialEstados`)
Para cumplir con los estándares de control interno de Banco Integral, cada transición de estado efectuada por el Solicitante, Coordinadora o Analista genera de manera automática y transaccional un registro histórico en la pestaña `HistorialEstados`:
* **Campos Registrados:** `ID_Historial` (correlativo), `fk_UniqueID_Solicitud` (enlace con UniqueID de iteración), `EstadoAlcanzado` (ej: DETENIDO, EN_PROCESO), `ComentarioRegistrado` (comentarios del operador o dictámenes), `UsuarioAccion` (correo del operador) y `FechaRegistro` (ISO timestamp).

### 2.6 Sistema de Notificaciones Directas por MailApp
El envío de notificaciones por correo electrónico se realiza de forma directa mediante la API nativa de Workspace `MailApp.sendEmail()` desde `Notifications.gs`.
* **Optimización de Persistencia:** Para mantener limpia la base de datos de Sheets y ahorrar cuotas de almacenamiento, los correos enviados no se registran en una hoja del Sheet en producción (se eliminó la pestaña de Logs de la hoja real).
* **Plantillas de Correo en Español:** Incorpora textos formales estructurados para las cuatro fases críticas (`REGISTRO`, `ASIGNACION`, `RECHAZO_DETENIDO` y `PUBLICACION`) resolviendo dinámicamente correos y nombres desde la caché de usuarios.

### 2.7 Sandbox de Desarrollo Offline (LocalStorage Fallback)
El archivo `api.ts` incluye un interruptor dinámico que detecta el entorno. Si la aplicación se ejecuta localmente (fuera del contenedor Web App de Google, donde `google` es indefinido), el sistema conmuta a un almacenamiento local simulado (`LocalStorage`), permitiendo probar todo el flujo operativo de creación, asignación, estados y ficha de publicación sin necesidad de conexión con Google Sheets.

---

## 3. Backlog de Funcionalidades Pendientes (Por Implementar)

Esta sección detalla los requerimientos de desarrollo y mejoras técnicas prioritarias identificadas para optimizar la operación continua del Portal.

### US-01: Automatización de la Migración de Datos Históricos de Power Apps
* **Requerimiento Técnico:** Desarrollar un script en Google Apps Script que permita conectarse, mapear y migrar los registros históricos generados por la versión anterior de la app en Power Apps (almacenados en formato Excel o SharePoint) hacia la estructura normalizada de 5 pestañas de Google Sheets.
* **Criterios de Aceptación:**
  * El script debe resolver los IDs relacionales de áreas y gerencias basadas en el nombre del solicitante histórico.
  * Debe generar el `UniqueID` inicial con sufijo `-1` para los registros históricos migrados.
  * Debe registrar un hito de auditoría en `HistorialEstados` marcando "Migración histórica desde Power Apps".

### US-02: Canal de Notificaciones en Google Chat (Webhook Integrado)
* **Requerimiento Técnico:** Expandir el módulo `Notifications.gs` para despachar alertas automáticas a salas dedicadas de Google Chat mediante Webhooks, notificando al equipo de analistas y coordinadoras cuando ingresen solicitudes o publicaciones pendientes.
* **Criterios de Aceptación:**
  * Se configurará la URL del webhook de la sala en las propiedades del script (`ScriptProperties.getProperty('CHAT_WEBHOOK_URL')`).
  * Los mensajes deben enviarse en formato de tarjeta estructurada (Card V2) detallando el ID de negocio, solicitante, prioridad y clasificación.
  * El despacho a Google Chat debe correr de forma asíncrona junto con el envío de correos.

### US-03: Módulo Web de Administración y Gestión de Colaboradores (CRUD RBAC)
* **Requerimiento Técnico:** Diseñar una nueva vista o pestaña de administración en el Portal (visible únicamente para usuarios con rol `ADMIN` o `COORDINADORA`) para dar de alta, modificar roles o desactivar colaboradores en la hoja `DimUsuarios` directamente desde la interfaz web, sin necesidad de abrir la hoja de cálculo.
* **Criterios de Aceptación:**
  * Un formulario para agregar nuevos colaboradores validando que el correo pertenezca al dominio institucional.
  * Selector para asociar el usuario a un Área/Gerencia de los catálogos disponibles.
  * Al guardar una modificación, el sistema debe gatillar automáticamente la función `clearCatalogCache()` para invalidar la caché de sesión y aplicar los cambios de inmediato.

### US-04: Dashboard Analítico de Rendimiento y SLAs
* **Requerimiento Técnico:** Construir una vista gráfica y estadística en el perfil de Coordinadora que analice los tiempos del ciclo de vida de las solicitudes, cruzando los timestamps de creación, asignación, finalización y publicación oficial de `FactSolicitudesUP` e `HistorialEstados`.
* **Criterios de Aceptación:**
  * Métricas clave visibles: Tiempo promedio de asignación (horas), Tiempo promedio de resolución por Analista (días).
  * Gráfico de barras que muestre el volumen de requerimientos por Gerencia y Área.
  * Listado de analistas con la cantidad de solicitudes activas y cerradas.

### US-05: Alertas de Vencimiento de Versiones Documentales (Cron Job)
* **Requerimiento Técnico:** Configurar un trigger horario diario (Time-driven Trigger) en Google Apps Script que audite la fecha de publicación de los documentos y envíe recordatorios por correo a los dueños del proceso (solicitantes y analistas) cuando un documento esté próximo a cumplir un año de vigencia sin revisión.
* **Criterios de Aceptación:**
  * El trigger se ejecutará diariamente de forma silenciosa.
  * Enviará un correo únicamente si el documento tiene clasificaciones documentales y su antigüedad está próxima al periodo límite de revisión corporativa (ej. 11 meses desde su `FechaPublicacion`).

### US-06: Buscador y Catálogo Corporativo de Documentos Oficiales
* **Requerimiento Técnico:** Implementar una barra de búsqueda inteligente y pública para cualquier colaborador autenticado en el banco. Esta barra consultará los registros en estado `PUBLICADO` para descargar directamente los PDFs maestros mediante los enlaces permanentes de `LinkGestionDocumental`.
* **Criterios de Aceptación:**
  * Búsqueda por palabras clave en el título del documento o código de nomenclatura.
  * Filtros de búsqueda por Tipo de Documento y Gerencia origen.
  * El catálogo público no mostrará comentarios de rechazo, nombres de analistas técnicos ni enlaces internos del workflow (`LinkUPS`) por confidencialidad.
