# Plan de Implementación e Ingeniería: Migración del Portal a Google Apps Script (GAS) (v3)

Este documento detalla el plan paso a paso para realizar la migración del **Portal de la Unidad de Procesos de Banco Integral** desde el entorno de desarrollo local hacia una solución empresarial serverless 100% alojada en **Google Workspace** mediante **Google Apps Script (GAS)**, utilizando la estructura de base de datos relacional real de su Google Sheet existente y optimizando recursos al eliminar almacenamiento innecesario de logs de correo.

---

## ESTRUCTURA DE LA BASE DE DATOS REAL (GOOGLE SHEETS)

La base de datos se aloja directamente en su Google Sheet configurado:
`https://docs.google.com/spreadsheets/d/1Nct8JjAjN7NZ6G5jFTJn6F8A0AzttcAWPZTdG2OJVpg/edit?usp=sharing`

La solución opera de forma nativa sobre las pestañas reales:
1. **`DimGerencias`**: ID_Gerencia, NombreGerencia, CorreoGerente.
2. **`DimAreas`**: ID_Area, NombreArea, fk_ID_Gerencia.
3. **`DimUsuarios`**: ID_Usuario, NombreUsuario, CorreoUsuario, Rol, fk_ID_Area.
4. **`FactSolicitudesUP`**: UniqueID, ID_Solicitud, fk_ID_UsuarioSolicitante, Prioridad, ClasificacionSolicitud, DetalleSolicitud, NombreDocumento, NombreIniciativa, DescripcionIniciativa, TipoDocumento, CodigoDocumento, VersionDocumento, EstadoSolicitud, fk_ID_AnalistaAsignado, SolicitudCorrecta, SolicitudComentario, ComentarioAnalista, LinkGestionDocumental, LinkUPS, JD_Documento, DadaDeBaja, FechaCreacion, FechaModificacion, FechaAutorizacion, FechaPublicacion.
5. **`HistorialEstados`**: ID_Historial, fk_UniqueID_Solicitud, EstadoAlcanzado, ComentarioRegistrado, UsuarioAccion, FechaRegistro.

---

## FASES DEL PLAN DE MIGRACIÓN

### FASE 1: Alineación de Entorno y Compilación Automática (AI Studio)
* **Objetivo:** Preparar el bundle monolítico de producción sin necesidad de herramientas locales.
* **Tareas Técnicas:**
  - [x] **Configuración del Bundler (`vite.config.ts`):** Añadir `vite-plugin-singlefile` para incrustar JS, CSS (Tailwind) y assets multimedia en Base64.
  - [x] **Generación de Entregable Monolítico:** Ejecutar el pipeline de compilación de AI Studio para empaquetar todo el proyecto React en el archivo `/index_compilado_gas.html` en la raíz.
  - [x] **Disponibilidad de Artefactos:** Dejar listo el archivo `/index_compilado_gas.html` para que el usuario pueda copiar su contenido directamente sin requerir Node.js en su máquina local.

### FASE 2: Backend en GAS - Controladores de Datos Relacionales (`Database.gs`)
* **Objetivo:** Implementar los controladores en Apps Script que operarán las pestañas relacionales de la base de datos real.
* **Tareas Técnicas:**
  - [x] **Consultas Optimizadas (`fetchSolicitudesGAS`):** Carga eficiente de la matriz relacional para poblar la interfaz web de React.
  - [x] **Flujo de Transacciones Integradas:** Inserción y edición de registros coordinando simultáneamente `FactSolicitudesUP` e `HistorialEstados`.
  - [x] **Transiciones de Estado de Negocio:** Rutinas dedicadas de evaluación (`evaluarSolicitudGAS`), documentación técnica (`publicarAnalistaGAS`) y cierre formal con publicación oficial (`cierreFormalGAS`).

### FASE 3: Autenticación Corporativa y RBAC (`Auth.gs`)
* **Objetivo:** Validar la sesión activa de Google Workspace de Banco Integral y resolver su rol de acceso corporativo.
* **Tareas Técnicas:**
  - [x] **Extracción de Identidad Activa:** Resolver el email real utilizando `Session.getActiveUser().getEmail()`.
  - [x] **Validación de DimUsuarios:** Buscar coincidencia exacta. Si no se encuentra registrado o está INACTIVO, lanzar excepción explícita de bloqueo de seguridad corporativo.
  - [x] **Resolución Jerárquica:** Cruzar información con `DimAreas` y `DimGerencias` para retornar el perfil completo id, name, email, role, areaId, area y gerencia.

### FASE 4: Pipeline de Alertas Electrónicas Directas (`Notifications.gs`)
* **Objetivo:** Traducir y centralizar la lógica de notificaciones en un módulo independiente sin sobrecargar el almacenamiento en Sheets.
* **Tareas Técnicas:**
  - [x] **Diseño Serverless Directo:** Usar la API nativa de Workspace `MailApp.sendEmail()` para despacho directo en tiempo real.
  - [x] **Plantillas Heredadas:** Incorporar textualmente las alertas de negocio:
    * **REGISTRO:** Alerta a coordinadoras sobre nueva solicitud pendiente.
    * **ASIGNACION:** Alerta conjunta a solicitante y analista sobre la designación del caso.
    * **RECHAZO_DETENIDO:** Notificación detallada de no conformidades para el Solicitante.
    * **PUBLICACION:** Notificación de cierre exitoso con número de acta/acuerdo JD y bajas vigentes.

### FASE 5: Enrutador de Entrada WebApp Serverless (`WebApp.gs`)
* **Objetivo:** Definir el punto de entrada que sirve la aplicación web y libera restricciones de renderizado.
* **Tareas Técnicas:**
  - [x] **Punto de Entrada Obligatorio (`doGet`):** Retornar la plantilla HTML usando `HtmlService.createTemplateFromFile('index')`.
  - [x] **Configuración Adaptable y Visual:** Habilitar viewport responsivo para pantallas móviles, fijar título institucional e integrar `setXFrameOptionsMode(ALLOWALL)` para funcionamiento libre dentro de intranets corporativas.

---

## GUÍA DE DESPLIEGUE RÁPIDO (CERO INSTALACIÓN LOCAL)

Siga estas instrucciones paso a paso para desplegar la aplicación directamente utilizando su Google Sheet existente:

### Paso 1: Abrir el Editor de Apps Script
1. Abra su Google Sheet existente:
   `https://docs.google.com/spreadsheets/d/1Nct8JjAjN7NZ6G5jFTJn6F8A0AzttcAWPZTdG2OJVpg/edit?usp=sharing`
2. En el menú superior, haga clic en **Extensiones** -> **Apps Script**.

### Paso 2: Crear los Archivos de Código (.gs)
Dentro del entorno de Apps Script, agregue cuatro archivos de tipo Script y asigne los siguientes nombres:
1. **`Database.gs`**: Copie y pegue todo el contenido del archivo local `/app_script_code/Database.gs` de este espacio de trabajo.
2. **`Notifications.gs`**: Copie y pegue todo el contenido de `/app_script_code/Notifications.gs` de este espacio de trabajo.
3. **`Auth.gs`**: Copie y pegue todo el contenido de `/app_script_code/Auth.gs` de este espacio de trabajo.
4. **`WebApp.gs`**: Copie y pegue todo el contenido de `/app_script_code/WebApp.gs` de este espacio de trabajo.

### Paso 3: Crear el Archivo de Interfaz de Usuario (`index.html`)
1. En el menú de Apps Script, haga clic en el botón de añadir archivo **`+`** y elija **HTML**.
2. Nómbrelo exactamente **`index`** (Apps Script guardará el archivo como `index.html`).
3. Abra el archivo compilado `/index_compilado_gas.html` en la raíz del explorador de archivos de este espacio de trabajo en AI Studio.
4. Copie todo el contenido del archivo `/index_compilado_gas.html` y péguelo en su nuevo archivo `index.html` de Apps Script, reemplazando cualquier plantilla de código inicial.

### Paso 4: Guardar y Desplegar como Aplicación Web
1. Haga clic en el icono del **Disco (Guardar todo)** en el editor de Apps Script.
2. Haga clic en **Implementar** (Deploy) -> **Nueva implementación** (New deployment).
3. Seleccione el tipo de implementación como **Aplicación web** (Web app).
4. Configure las opciones:
   - **Descripción**: `Portal de Procesos V3`
   - **Ejecutar como**: `Usuario que accede a la aplicación web` (o `Yo` si prefiere delegar sus permisos del Sheet y de correo a los usuarios del portal). *Se recomienda seleccionar `Yo (su correo)` para que la aplicación escriba en el Sheet y envíe correos electrónicos en nombre del sistema institucional sin obligar a cada solicitante a autorizar de forma manual el acceso a las hojas.*
   - **Quién tiene acceso**: `Cualquier persona en su organización` (o `Cualquier persona` si es para pruebas abiertas).
5. Haga clic en **Implementar** y apruebe las solicitudes de autorización de permisos de Google.
6. **¡Listo!** Copie la URL de la aplicación web que le proporciona la interfaz. Esa es su aplicación en producción.
