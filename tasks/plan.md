# Implementation Plan: Role-Based Views & Security Changes

## Overview
Implement role-based view and navigation constraints on the React frontend, update target mock users, and fix missing notification triggers and Drive sharing permissions in the Google Apps Script backend.

## Architecture Decisions
- **`authorizedRole` State:** Introduce an `authorizedRole` state in `App.tsx` to hold the official validated role from the database. Treat `ADMIN` and `COORDINADORA` identically for navigation (giving them access to all 3 views).
- **Conditional Selector rendering:** Conditionally render the role selector cards in `RoleSelector.tsx` based on the user's `authorizedRole`.
- **Navigation Lock:** Hide access to the selector screen and role-switching floating button for users with the `SOLICITANTE` role.
- **Drive Permission Restriction:** Update the attachment file creation in `Database.gs` to share documents within the organization (`Access.DOMAIN_WITH_LINK`) instead of public access.
- **Backend Email Triggers:** Explicitly invoke `sendEmailNotificationGAS` for the `'REGISTRO'` event during request creation and correction in `Database.gs`.

---

## Task List

### Phase 1: GAS Backend Updates
- [x] **Task 1: Trigger 'REGISTRO' email notifications in `Database.gs`**
  - **Description:** Invoke notification dispatch when a new request is created (`createSolicitudGAS`) and when it is corrected/re-submitted (`corregirSolicitudGAS`).
  - **Acceptance criteria:** `sendEmailNotificationGAS('REGISTRO', ...)` is called on creation and correction.
  - **Verify:** Code inspection of functions inside `Database.gs`.
  - **Files:** `app_script_code/Database.gs`
  - **Scope:** Small
- [x] **Task 2: Secure Drive sharing permissions in `Database.gs`**
  - **Description:** Change the Drive attachment sharing rule from `Access.ANYONE_WITH_LINK` to `Access.DOMAIN_WITH_LINK`.
  - **Acceptance criteria:** Sharing is restricted to domain level.
  - **Verify:** Code inspection.
  - **Files:** `app_script_code/Database.gs`
  - **Scope:** XS

### Checkpoint: Backend Core
- [x] Google Apps Script files `Database.gs` are updated and clean.

### Phase 2: Frontend Mock and Login Updates
- [x] **Task 3: Update mock users and login shortcut buttons**
  - **Description:** Update `mockUsers` in `api.ts` and shortcut buttons in `LoginPage.tsx` to consider Roberto Sanabria, Charly Garcia, Luis Spinetta, and Fito Paez.
  - **Acceptance criteria:** Login screen suggested buttons show the 4 target users with their official roles.
  - **Verify:** Run local dev server, view buttons on login screen.
  - **Files:** `src/services/api.ts`, `src/components/LoginPage.tsx`
  - **Scope:** S

### Phase 3: Role-Based Views and Controls
- [x] **Task 4: Filter RoleSelector and Header options based on role**
  - **Description:** Add `authorizedRole` prop to `RoleSelector` and `Header`, hiding cards and the Home icon for `SOLICITANTE`.
  - **Acceptance criteria:**
    - Solicitante hides selector choices and Home button.
    - Analista hides Coordinadora card.
  - **Verify:** Manual check in local browser.
  - **Files:** `src/components/RoleSelector.tsx`, `src/components/Header.tsx`
  - **Scope:** S
- [x] **Task 5: Integrate `authorizedRole` state in App component**
  - **Description:** Set and manage `authorizedRole` state in `App.tsx`, hiding the floating selector button for `SOLICITANTE` and locking them into the dashboard.
  - **Acceptance criteria:** `authorizedRole` state tracks Sheets/Mock profile role. Solicitantes are locked out of selector screen.
  - **Verify:** Log in as Fito Paez (`SOLICITANTE`) and verify no selector access exists.
  - **Files:** `src/App.tsx`
  - **Scope:** S

### Checkpoint: Local Navigation
- [x] Run local dev server and manually test all 4 user accounts. All role selector and navigation constraints work perfectly.

### Phase 4: Production Compilation
- [x] **Task 6: Compile production single-file bundle**
  - **Description:** Run Vite build to compile the React code and output the monolithic `index_compilado_gas.html`.
  - **Acceptance criteria:** Compilation succeeds and outputs ~450 KB monolithic HTML with all styles and scripts inlined.
  - **Verify:** `npm run build` succeeds, search for GAS integration function hooks in the compiled HTML.
  - **Files:** `index_compilado_gas.html`
  - **Scope:** XS

### Checkpoint: Complete
- [x] Monolithic HTML is generated and ready to copy-paste.
- [x] All code conforms to specifications.

---

## Risks and Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Google Apps Script API playground is unavailable in local dev | Medium | Maintain the fully functional mock logic when `google` is undefined so local browser testing remains 100% accurate. |
| Hardcoded sheet names mismatch | Low | Already verified that `FactSolicitudesUP` and other sheet names match between code and actual spreadsheet. |
