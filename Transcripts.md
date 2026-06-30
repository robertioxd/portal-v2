# **TRANSCRIPCIÓN: PORTAL DE UNIDAD DE PROCESOS**

Este documento sirve como referencia para el desarrollo del sistema y futuras consultas sobre los flujos de información. El portal tiene como objetivo realizar la **gestión documental** y atender las distintas solicitudes que las áreas realizan a la Unidad de Procesos.

Las solicitudes pueden clasificarse en:

* Actualizaciones de documentos.  
* Actualizaciones de plan anual.  
* Apoyos en iniciativas.  
* Creaciones de nuevos documentos.  
* Documentos para reguladores.

## **1\. Inicio de Sesión y Roles del Sistema**

El acceso a la plataforma se realiza a través de una página de **Login**. El ingreso no requiere introducir usuario y contraseña manualmente, sino que se realiza **directamente mediante la cuenta de Gmail**.

El sistema verifica el correo electrónico entrante con una tabla de usuarios en la base de datos que contiene nombres, correos y roles asignados. Al ingresar, el sistema le asigna automáticamente al usuario las vistas que le corresponden.

### **Roles Disponibles:**

1. **Solicitante:** Solo tiene acceso al menú de solicitante para crear y consultar sus peticiones. Las solicitudes que aparecen son solo las que este usuario pone y no la de los demas.  
2. **Analista:** Tiene acceso al menú de solicitante y al de analista.  
3. **Coordinador / Coordinadora:** Tiene acceso al menú de solicitante, coordinador y analista (ya que en ocasiones puede actuar como analista).  
4. **Admin (Administrador):** Usuario único o equipo encargado del desarrollo y soporte técnico de la aplicación.

## **2\. Ciclo de Vida de una Solicitud (Estados)**

Toda solicitud pasa por diferentes estados a lo largo de su gestión:

* **Pendiente por asignar:** Estado inicial cuando el solicitante crea la petición.  
* **Asignado:** Cuando la coordinadora asigna la solicitud a un analista específico.  
* **En proceso:** El analista ya se encuentra trabajando en la solicitud.  
* **En revisión:** El analista ha enviado una propuesta y está a la espera de *feedback* por parte del área solicitante.  
* **Detenido:** Si la coordinadora o el analista detectan inconsistencias o falta de información, la solicitud se frena y regresa al solicitante para corrección.  
* **Finalizado:** El trabajo técnico del analista ha concluido.  
* **Publicación pendiente:** Aplica solo para cambios documentales. El analista llena una ficha técnica con los enlaces definitivos para la revisión final de la coordinadora.  
* **Publicado / Cerrado:** La coordinadora aprueba la publicación y la solicitud pasa al histórico.

## **3\. Flujo del Solicitante**

Al ingresar al menú de **Solicitante**, el usuario visualiza una tabla con el histórico de sus solicitudes.

### **Vista de Consultas (Tabla General):**

La tabla incluye las siguientes columnas: **ID**, **Clasificación**, **Nombre del documento**, **Analista asignado** (si no hay, muestra *"Sin analista asignado"*), **Estado**, **Fechas** (creación y última modificación en una misma columna) y un botón de **Acciones (Ver detalles)**.

**Nota:** Al ver los detalles, el usuario puede consultar toda la información registrada y los comentarios agregados por la coordinadora o el analista en cada iteración. También cuenta con filtros para buscar por gerencia o área.

### **Creación de una Nueva Solicitud:**

Al hacer clic en **"Ingresar nueva solicitud"**, se abre un formulario dividido en pasos:

#### **Paso 1: Datos de la Solicitud**

* **Gerencia y Área Solicitante:** Se auto-llenan de forma obligatoria y no editable, cruzando los datos del login con la base de datos de Recursos Humanos.  
* **Clasificación de la Solicitud:** Menú desplegable con las opciones ya mencionadas.  
* **Detalle Específico:** Campo condicional que cambia según la clasificación seleccionada:  
  * *Actualización de documento / Plan anual:* Muestra "Envío a revisión" y "Solicitud de documento editable".  
  * *Apoyo a iniciativa:* Muestra "Análisis de impacto" y "Participación de recurso".  
  * *Creación de nuevo documento:* Muestra "Gestión de calidad" y "Participación de recurso".  
  * *Documentos para reguladores:* Selecciona automáticamente "Solicitudes de documento".

#### **Paso 2: Complete los Campos (Variables según la clasificación)**

Si se selecciona, por ejemplo, **Actualización de documento**, el sistema solicita de forma dinámica:

* Nombre del documento.  
* Tipo de documento (Procedimiento, política, manual, norma, etc.).  
* Botón/Toggle para archivos adjuntos (Si se activa "Sí", habilita el campo de carga; si se desactiva, el campo se oculta).  
* Información o comentarios adicionales.

El usuario puede hacer clic en **"Guardar"** para registrar la solicitud internamente o en **"Limpiar campos"** para reiniciar el formulario.

## **4\. Flujo de la Coordinadora**

Cuando un solicitante guarda una petición, el sistema envía una **notificación automática por correo (Gmail) o Google Chat** a la coordinadora.

Al ingresar al menú de **Coordinadora**, cuenta con dos opciones principales:

### **A. Solicitudes a Asignar**

Muestra una tabla con filtros por gerencia, área, clasificación y un filtro de **Antigüedad por días** (por ejemplo, si se digita "90", la tabla mostrará solo solicitudes con 90 días o más de creación).

La tabla contiene el ID, nombre del solicitante, gerencia, área, clasificación, detalles y fecha de creación. Al final de cada registro, está el botón **"Evaluar y asignar"**.

#### **Pantalla de Evaluación y Asignación:**

Presenta un panel dividido: a la derecha, todos los detalles inmodificables de la solicitud; a la izquierda, el panel de acciones. Tras habilitar la edición, la coordinadora debe responder a la pregunta: **¿La solicitud es correcta?**

* **Opción NO:** El sistema le obliga a redactar comentarios de rechazo. Al guardar, el estado de la solicitud cambia a **Detenido** y se notifica al solicitante.  
  **Flujo de Corrección:** El solicitante recibe el aviso, entra a la plataforma (donde se le habilita temporalmente un botón de edición en su registro), corrige los campos manteniendo el mismo ID y vuelve a enviar. La solicitud regresa al estado *Pendiente por asignar*.  
* **Opción SÍ:** Puede agregar comentarios adicionales y debe seleccionar un analista en un menú desplegable (por ejemplo, *Daniel Murillo*). Al seleccionarlo, se muestra su correo electrónico de forma automática (no editable). Al hacer clic en **"Guardar cambios"**, se envía una notificación tanto al solicitante como al analista asignado.

### **B. Revisar Solicitudes Internas (Validación de Publicaciones)**

*(Ver detalle en la sección 5.1)*

## **5\. Flujo del Analista**

El analista recibe la notificación y entra a su menú, el cual tiene tres secciones: **Estado de solicitudes**, **Solicitudes finalizadas** e **Ingresar solicitudes internas (Publicación)**.

### **A. Estado de Solicitudes**

Muestra las tareas pendientes en una tabla con: ID, nombre del documento, clasificación, analista, origen (gerencia y área concatenadas), fechas (creación y modificación), estado y el botón "Ver detalles".

**Filtros:** Por defecto, la tabla aparece filtrada con las solicitudes asignadas al analista que inició sesión, ordenadas de forma descendente por antigüedad (de la más antigua a la más reciente). Al hacer clic en el encabezado de las fechas, se puede invertir este orden. Si ingresa la coordinadora a esta vista, ella puede levantar el filtro para ver el estado de todos los analistas del equipo.

### **B. Gestión de la Solicitud:**

El analista ingresa a "Ver detalles", habilita la edición en el panel izquierdo y cambia el estado de *Asignado* a:

* **En proceso:** Comienza a trabajar en la documentación. Si detecta que falta información que la coordinadora no notó, puede cambiar el estado a **Detenido** con comentarios para que el solicitante corrija.  
* **En revisión:** Cuando el analista termina una propuesta y la envía por correo al área solicitante para recibir comentarios. Si hay observaciones, la solicitud puede regresar a *En proceso*.  
* **Finalizado:** Cuando el documento o la atención está lista y aprobada por el área. Al guardar este estado, el registro desaparece de la pantalla de "Estado de solicitudes" y se mueve a la sección de **Solicitudes finalizadas**.

### **5.1 Subflujo de Publicación (Para cambios documentales)**

Si la solicitud finalizada corresponde a las clasificaciones de *Actualización de documento, Actualización de plan anual o Creación de nuevo documento*, se activa una fase obligatoria en la sección **"Ingresar solicitudes internas"**. Aquí el analista debe registrar formalmente la publicación del documento en el repositorio del banco a través del siguiente formulario:

| Campo | Descripción |
| :---- | :---- |
| **Selección de Solicitud** | El analista elige la solicitud finalizada correspondiente. |
| **Tipo de documento** | Se precarga desde la solicitud original (puede modificarse si hubo un error inicial). |
| **ID de referencia** | El ID original de la solicitud (auto-llenado, no editable). |
| **Código de documento** | Código técnico que el analista le asigna al documento. |
| **Nombre del documento** | Nombre oficial final. |
| **Versión** | Número de versión actual del documento. |
| **Código Nomenclatura Generado** | Campo automático no editable que concatena: Código \+ Nombre \+ Versión. |
| **Fechas** | Campos para ingresar la *Fecha de autorización* y *Fecha de publicación*. |
| **Junta Directiva Documento** | Campo informativo relacionado con aprobaciones de junta. |
| **Dar de baja versión anterior** | Desplegable con tres opciones: *No aplica*, *Sí (dar de baja versión antigua)*, o *No (coexisten ambos documentos)*. |
| **Link Gestión Documental** | Enlace del archivo PDF en el repositorio institucional accesible para todo el banco. |
| **Link UPS** | Enlace del archivo editable en la carpeta interna de la Unidad de Procesos. |
| **Comentarios** | Observaciones finales del analista para la coordinadora. |

Al hacer clic en **"Guardar y registrar publicación"**, el expediente se traslada a la revisión de la coordinadora.

## **6\. Cierre y Aprobación Final**

La coordinadora ingresa a **"Revisar solicitudes internas"** (Solicitudes de publicación). Al seleccionar el registro y hacer clic en **"Ver detalles"**, el sistema le despliega toda la información estructurada por el analista y el solicitante.

En el panel izquierdo de acciones, ella dictamina:

* **Aprobado \- SÍ:** Los enlaces y datos son correctos. El documento queda oficialmente indexado, la solicitud cambia al estado **Publicado/Cerrado** (histórico) y se envía una notificación final de cierre exitoso al solicitante.  
* **Aprobado \- NO:** Requiere correcciones en la ficha de publicación. Se devuelve al analista con comentarios para los ajustes correspondientes.

# **TRANSCRIPCIÓN: REQUERIMIENTOS TÉCNICOS Y MODELADO DE DATOS**

Una vez habiendo hablado de la lógica y el flujo del *front-end* de la aplicación (aquello con lo que el usuario interactuaría), necesitamos ver las cuestiones con las que el usuario no interactúa (*back-end*). Necesito que traduzcamos estos requerimientos en las cuestiones específicas que se necesitan para lograr lo que voy requiriendo.

## **1\. Integraciones y Notificaciones**

Como mencionaba en un audio anterior, en esta aplicación se va a requerir el envío de notificaciones automáticas, ya sea por **correo electrónico** o por medio de mensajes a un **Google Chat**.

Necesitamos investigar cómo se puede realizar toda esta cuestión de las APIs necesarias y sus limitaciones dentro de **Google AI Studio**.

## **2\. Almacenamiento de Datos (Base de Datos)**

Respecto a las bases de datos, por el volumen anual de las solicitudes con las que se va a trabajar, **no va a ser necesario** utilizar una base de datos dedicada o de mediana escala. Como el volumen de registros por año es pequeño, vamos a utilizar **Google Sheets** (la hoja de cálculo integrada de Google) como nuestro almacenamiento principal para los registros de las solicitudes y la información relacionada.

Por lo tanto, una de las situaciones que necesitamos investigar es cómo desarrollar esa integración de almacenamiento entre **Google AI Studio** y **Google Sheets**.

## **3\. Migración de Datos desde Power Apps**

La idea inicial será generar la plantilla del documento y dejarla vacía (o con datos de prueba), porque luego lo que haremos es cargarle los datos provenientes de la versión anterior de la aplicación que estaba desarrollada en **Power Apps**. Es decir, vamos a pasar los datos que se han recolectado en Power Apps hacia esta nueva versión.

Muy probablemente sea un proceso manual, pero si puedes investigar cómo podemos automatizar o facilitar esta migración de datos, sería ideal. Para ello, debemos tener en cuenta que el modelado y los campos van a cambiar un poco.

## **4\. Propuesta de Modelado de Datos (Estructura de Tablas)**

El modelo de datos inicial se estructurará principalmente en las siguientes tablas y columnas:

### **Tabla 1: Gerencias**

* **ID\_Gerencia** (Llave primaria)  
* **Nombre\_Gerencia**  
* **Correo\_Gerente** (Correspondiente a esa gerencia)

### **Tabla 2: Áreas**

* **ID\_Área** (Llave primaria)  
* **Nombre\_Área**  
* **ID\_Gerencia** (*Foreign Key* para relacionarla con su respectiva gerencia)

### **Tabla 3: Usuarios**

* **ID\_Usuario** (Llave primaria)  
* **Nombre\_Usuario**  
* **Correo\_Usuario**  
* **Rol**  
* **ID\_Área** (*Foreign Key*. Al relacionar al usuario con un área, se relaciona también con una gerencia por dependencia transitiva).

### **Tabla 4: Fact\_Solicitudes\_UP**

Esta tabla contendrá el grueso de la información de las solicitudes.

* **ID\_Solicitud**  
* **Unique\_ID:** Mi idea es que sea una concatenación del *ID\_Solicitud* con un número correlativo según la iteración o cambio de estado (por ejemplo: `UP-511-1`, `UP-511-2`, `UP-511-3`).  
  **Propósito del Unique\_ID:** Esto servirá para registrar las diferentes iteraciones de estado que haga el analista. Nos permitirá guardar un historial con cada edición, los comentarios específicos y los cambios que se van haciendo a lo largo del proceso, en lugar de simplemente sobreescribir el registro. Así podremos realizar posteriormente análisis de datos sobre las solicitudes.  
* *Demás campos técnicos y de control de la solicitud.*

### **Tabla 5: Archivos Adjuntos**

* **ID\_Adjunto**  
* Campos para gestionar los archivos que se van cargando en las diferentes etapas de los estados de la solicitud.

## **5\. Opciones de Despliegue (Deployment)**

Para el despliegue de la aplicación, actualmente tengo dos alternativas en mente:

### **Opción A: Despliegue desde Google AI Studio**

Dado que estamos haciendo el desarrollo dentro de **Google AI Studio**, se puede utilizar su opción de publicación integrada. Para esto, el sistema requiere hacer una acoplación con **Google Cloud**, solicitando confirmar el proyecto de **Google Cloud Project** en el cual la aplicación publicada va a ser almacenada.

### **Opción B: Migración a Google Apps Script**

La otra alternativa es desarrollar y alojar la aplicación directamente en **Google Apps Script**.

* **Ventajas:** Permite realizar la autenticación de usuarios sin depender de Firebase (usando las propias herramientas de Google) y facilita la conexión directa con Google Sheets. Además, el alojamiento es gratuito a través de la cuenta institucional.  
* **Requerimientos:** Para implementar esto, entiendo que se requeriría hacer una traducción del código. Actualmente la app utiliza **TypeScript** (y posiblemente algún *framework*), mientras que Google Apps Script opera principalmente con **JavaScript** puro, **HTML** y **CSS**. Habría que investigar qué tan viable es adaptar el código a este entorno.

