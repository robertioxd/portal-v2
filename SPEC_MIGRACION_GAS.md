# Spec: Google Apps Script Migration (Banco Integral - Portal Procesos)

## Objective
Enable seamless migration of the Portal de la Unidad de Procesos (Banco Integral) from a full-stack containerized architecture to a serverless Google Workspace environment (Google Sheets + Google Apps Script). The frontend must run as a single-file SPA (Single Page Application) embedded inside an Apps Script Web App, communicating directly with Google Sheets using native `google.script.run` RPC.

### Assumptions
1. **Target Environment**: Standard Google Workspace container with a Google Sheets spreadsheet acting as the persistence layer.
2. **Offline Local Fallback**: The local development environment retains fully-functional local storage mocks to support offline development.
3. **No External AI Dependencies**: Gemini AI features (and corresponding API keys) have been omitted per user request.
4. **Single-File Compilation**: Vite with `vite-plugin-singlefile` compiles React, Tailwind CSS, and custom scripts into a single `dist/index.html` file of ~450 KB, ready for copy-pasting.

---

## Tech Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion (`motion/react`).
- **Bundler**: Vite 5+ with `vite-plugin-singlefile` (to inline assets in HTML).
- **Backend**: Google Apps Script (GAS) acting as serverless endpoints.
- **Database**: Google Sheets (Spreadsheet with `FactSolicitudesUP`, `DimUsuarios`, `HistorialEstados` sheets).
- **Email Delivery**: Native `MailApp` API.

---

## Commands
- **Install Dependencies**: `npm install`
- **Development Server**: `npm run dev`
- **Linter Validation**: `npm run lint`
- **Production Compilation (Single HTML)**: `npm run build`
- **Compile Applet**: Runs full compilation pipeline to generate `dist/index.html`.

---

## Project Structure
- `/src/services/api.ts` - Bridge layer that detects the GAS environment (`google !== undefined`) and routes calls to `google.script.run` or LocalStorage mocks.
- `/vite.config.ts` - Configured with `vite-plugin-singlefile` to bundle assets into `/dist/index.html`.
- `/app_script_code/` - Holds all native Google Apps Script source files:
  - `Database.gs` - Handles spreadsheet row operations, records fetching, edits, and state transitions.
  - `Notifications.gs` - Dispatches immediate, transactional email alerts via `MailApp`.
  - `WebApp.gs` - Entrypoint for the server WebApp serving `index.html` with responsive viewport configurations.

---

## Code Style
All native GAS calls are wrapped inside Javascript `Promises` to maintain asynchronous consistency without altering React state managers:

```typescript
async function executeGASAction(params: any): Promise<any> {
  if (typeof google !== 'undefined') {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler((result: any) => resolve(result))
        .withFailureHandler((err: any) => reject(new Error(err.message || err)))
        .gasFunctionName(params);
    });
  }
  return executeLocalFallback(params);
}
```

---

## Testing Strategy
1. **Local Sandbox**: Verified and tested via Vite dev server using mock data, local storage, and custom workflow simulations.
2. **Static Compilation Check**: Validated using `tsc --noEmit` and `vite build` to guarantee zero dependency leaks.
3. **Live Apps Script Verification**: Success handler validation to ensure error-free data flows on the target Spreadsheet.

---

## Boundaries
- **Always do**: Wrap GAS handlers in structured `try/catch` blocks and return JSON-serializable objects.
- **Ask first**: Making structural schema changes to existing Sheets columns.
- **Never do**: Add credentials, server-side environment variables, or hardcoded API keys to client-side scripts.

---

## Success Criteria
1. Run `npm run build` to successfully generate a single monolithic `dist/index.html`.
2. The `api.ts` file correctly detects `typeof google !== 'undefined'` to trigger server-side RPC functions.
3. In production, WebApp serving loads the SPA flawlessly within Google's sandboxed iframe container.

---

## Deployment Steps for the User (Zero-Setup Guide)

Since compiling the SPA into a single file requires Node.js and specialized plugins, **we have already compiled it for you!** The `dist/index.html` has been built successfully inside our container and is ready to use.

Here are the step-by-step instructions to get your app running in your corporate Google account:

### Step 1: Use your Existing Google Spreadsheet
1. You **do not need to create a new spreadsheet**! We have pre-configured the application to use your existing base database template:
   `https://docs.google.com/spreadsheets/d/1Nct8JjAjN7NZ6G5jFTJn6F8A0AzttcAWPZTdG2OJVpg/edit?usp=sharing`
2. This spreadsheet already contains the required sheets (tabs) with their correct column structures:
   - `FactSolicitudesUP`
   - `DimUsuarios`
   - `HistorialEstados`

### Step 2: Open the Apps Script Editor
1. In your Google Sheet, click on **Extensions** -> **Apps Script** (this opens the code editor).

### Step 3: Paste the Server Code (`.gs` files)
Create the following script files inside the Apps Script editor:
1. **`Database.gs`**: Copy the complete content from our `/app_script_code/Database.gs` file and paste it into a file with the same name.
2. **`Notifications.gs`**: Copy the complete content from our `/app_script_code/Notifications.gs` file and paste it into a file with the same name.
3. **`WebApp.gs`**: Copy the complete content from our `/app_script_code/WebApp.gs` file and paste it into a file with the same name.

### Step 4: Create the UI File (`index.html`)
1. In your Apps Script project, click the **`+` (Add a file)** icon next to files and select **HTML**.
2. Name it exactly **`index`** (it will auto-append `.html`, making it `index.html`).
3. Open our built `/dist/index.html` file (located in the file explorer in this workspace).
4. Copy its entire content (it contains all React code, Tailwind styles, and scripts inlined) and paste it into your new `index.html` file in the Apps Script editor, replacing any default content.

### Step 5: Save and Deploy!
1. Click the **Save** (disk icon) to save all files in your Apps Script editor.
2. Click **Deploy** -> **New deployment**.
3. Select type **Web app**.
4. Configure the settings:
   - **Description**: `Portal de Procesos V3`
   - **Execute as**: `Me` (this gives the app your permissions to modify the Sheet and send emails).
   - **Who has access**: `Anyone within your organization` (or `Anyone` to allow standard access).
5. Click **Deploy** and authorize permissions when prompted.
6. Copy the **Web App URL** provided. That is your live production portal!
