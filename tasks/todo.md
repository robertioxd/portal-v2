# Tasks Todo List

- [x] **Task 1: Trigger 'REGISTRO' email notifications in `Database.gs`**
  - Acceptance: `sendEmailNotificationGAS('REGISTRO', ...)` is called on creation and correction.
  - Verify: Code inspection of functions inside `Database.gs`.
  - Files: `app_script_code/Database.gs`

- [x] **Task 2: Secure Drive sharing permissions in `Database.gs`**
  - Acceptance: Sharing is restricted to domain level.
  - Verify: Code inspection.
  - Files: `app_script_code/Database.gs`

- [x] **Task 3: Update mock users and login shortcut buttons**
  - Acceptance: Login screen suggested buttons show the 4 target users with their official roles.
  - Verify: Run local dev server, view buttons on login screen.
  - Files: `src/services/api.ts`, `src/components/LoginPage.tsx`

- [x] **Task 4: Filter RoleSelector and Header options based on role**
  - Acceptance: Solicitante hides selector choices and Home button; Analista hides Coordinadora card.
  - Verify: Manual check in local browser.
  - Files: `src/components/RoleSelector.tsx`, `src/components/Header.tsx`

- [x] **Task 5: Integrate `authorizedRole` state in App component**
  - Acceptance: `authorizedRole` state tracks Sheets/Mock profile role. Solicitantes are locked out of selector screen.
  - Verify: Log in as Fito Paez (`SOLICITANTE`) and verify no selector access exists.
  - Files: `src/App.tsx`

- [x] **Task 6: Compile production single-file bundle**
  - Acceptance: Compilation succeeds and outputs ~450 KB monolithic HTML with all styles and scripts inlined.
  - Verify: `npm run build` succeeds, search for GAS integration function hooks in the compiled HTML.
  - Files: `index_compilado_gas.html`
