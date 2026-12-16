# Frontend Developer Guide & AI Workflow Runbook (`shraddha-portal`)

This runbook guides human developers and AI pair programmers through the end-to-end development lifecycle for the **Shraddha Portal** (`shraddha-portal`). It covers ticket ingestion, contract locking, offline mock-driven frontend implementation, quality validation, and spec archival using **OpenSpec**.

---

## 🏛️ Ecosystem Architecture & Core Concepts

The Shraddha platform adheres to a **Contract-First, Decoupled Architecture**:

```
 ┌─────────────────────────────────────────────────────────────┐
 │                shraddha-specs (Central Store)              │
 │      Single Source of Truth (SSOT) & API Contracts          │
 └──────────────────────────────┬──────────────────────────────┘
                                │
        ┌───────────────────────┴───────────────────────┐
        ▼                                               ▼
┌──────────────────────────────┐        ┌──────────────────────────────┐
│  shraddha-portal (Frontend)  │        │      shraddha (Backend)      │
│  Vue 3, TypeScript, PrimeVue │        │   .NET 8 Clean Architecture  │
│  Offline Mocks: mockRegistry │        │   MediatR, CQRS, EF Core     │
└──────────────────────────────┘        └──────────────────────────────┘
```

1. **Central Spec Store (`shraddha-specs`)**: The Single Source of Truth (SSOT). All API contracts, DTO schemas, and GIVEN / WHEN / THEN behavioral scenarios live here.
2. **Frontend Independence (`shraddha-portal`)**: Frontend engineers develop against contract-locked mock fixtures (`src/mocks/fixtures/`) enabled via `VITE_USE_MOCK_API=true`. Frontend progress is never blocked waiting for backend deployments.
3. **Strict Repository Scoping**: When working in `shraddha-portal`, code edits are strictly confined to the frontend repository. Backend services and controllers are implemented separately in `shraddha`.

---

## 📍 Repository Execution Reference

| Role                         | Repository        | Used for                                                                   |
| :--------------------------- | :---------------- | :------------------------------------------------------------------------- |
| **FE Repository**            | `shraddha-portal` | Feature branch, frontend code, mocks, tests, FE commits                    |
| **BE Repository**            | `shraddha`        | Feature branch, backend code, tests, BE commits                            |
| **Central Specs Repository** | `shraddha-specs`  | OpenSpec slash commands (`/opsx:*`) and all spec artifacts (the `--store`) |

Every workflow step below begins with a **📍 Execution location** note. The `/opsx:*` slash commands were tested and run successfully from the `shraddha-specs` repository.

> [!NOTE]
> Active proposals can be updated via the `/opsx:update` slash command (or AI prompt) and synchronized with the latest Redmine ticket data via the terminal CLI (`npm run redmine <id> -- --update`). Additionally, `openspec update` can be run to keep OpenSpec instruction files synchronized with the latest CLI version.

---

## ⚡ Quick-Reference Workflow Matrix

|  Step  | Phase                 | 📍 Repository                                                        | 💻 Human Terminal Command                                                          | 🤖 Slash Command                              | Purpose                                                             |
| :----: | :-------------------- | :------------------------------------------------------------------- | :--------------------------------------------------------------------------------- | :-------------------------------------------- | :------------------------------------------------------------------ |
| **1**  | **Initialize**        | `shraddha-specs` (+ FE/BE once)                                      | `openspec init` (plus `openspec store register "<specs-path>"` for FE/BE)          | —                                             | Initialize OpenSpec, select/configure tools                         |
| **2**  | **Branch**            | `shraddha-portal` / `shraddha`                                       | `git checkout -b feature/<id>-<name>`                                              | —                                             | Isolate work in the FE/BE repository                                |
| **3**  | **Propose**           | `shraddha-specs`                                                     | `npm run redmine <id> -- --propose --store shraddha-specs`                         | `/opsx:propose <id> --store shraddha-specs`   | Create proposal, specs, design, tasks                               |
| **4**  | **Update**            | `shraddha-specs`                                                     | `npm run redmine <id> -- --update --store shraddha-specs`                          | `/opsx:update <slug> --store shraddha-specs`  | Refine an **active** (unarchived) proposal when requirements change |
| **5**  | **Review**            | `shraddha-specs`                                                     | `openspec status --change "<slug>" --store shraddha-specs`                         | —                                             | Review contracts, design, tasks before coding                       |
| **6**  | **Apply**             | `shraddha-specs` (code edits in FE/BE)                               | `openspec instructions apply --change "<slug>" --store shraddha-specs`             | `/opsx:apply <slug> --store shraddha-specs`   | Implement tasks                                                     |
| **7**  | **Verify (optional)** | `shraddha-specs`                                                     | —                                                                                  | `/opsx:verify <slug> --store shraddha-specs`  | Check implementation matches the change artifacts, before archiving |
| **8**  | **App Validation**    | `shraddha-portal` / `shraddha`                                       | FE: `npm run type-check && npm run test:coverage && npm run lint && npm run build` | —                                             | Application-level tests, lint, build, manual/live checks            |
| **9**  | **Commit & Push**     | `shraddha-portal` / `shraddha` (+ `shraddha-specs` for task updates) | `git commit -m "feat(<module>): <summary> refs #<id>"`                             | —                                             | Commit code and updated spec artifacts in their own repositories    |
| **10** | **Archive**           | `shraddha-specs`                                                     | `openspec archive "<slug>" --store shraddha-specs`                                 | `/opsx:archive <slug> --store shraddha-specs` | Merge delta specs into canonical specs                              |

> [!IMPORTANT]
> **Once a proposal has been archived, developers should normally create a new OpenSpec change for any further modifications rather than reopening the archived proposal.** See [Changes After Archiving](#-changes-after-archiving).

---

## 📖 Step-by-Step Developer Walkthrough

### Step 1: OpenSpec Initialization & Tool Selection (Run Once)

> **📍 Execution location:**
>
> - **Central Specs Repository:** `shraddha-specs` — run `openspec init`.
> - **FE Repository:** `shraddha-portal` — install dependencies, register the store, configure `.env.local`.
> - **BE Repository:** `shraddha` — register the store as per backend guidelines.

`openspec init` initializes OpenSpec in the repository and lets developers select/configure the tools (AI assistants) they use.

```powershell
# 1. Install dependencies & OpenSpec CLI
npm install
npm install -g @fission-ai/openspec@latest

# 2. Initialize OpenSpec and select/configure tools
openspec init

# 3. (Optional / Maintenance) Update OpenSpec instruction files & AI configurations
openspec update
# Or force update when upgrading tools:
openspec update --force

# 4. Register local clone of the central spec repository
openspec store register "D:\2025\shraddha-specs"

# 5. Verify store health
openspec store doctor shraddha-specs
```

Create `.env.local` in the project root to authenticate with the issue tracker:

```ini
REDMINE_BASE_URL=https://redmine.opentrends.net
REDMINE_API_KEY=your_redmine_api_key_here
```

---

### Step 2: Create a Clean Feature Branch

> **📍 Execution location:**
>
> - **FE Repository:** `shraddha-portal` — frontend feature branch.
> - **BE Repository:** `shraddha` — backend feature branch (if the change has backend work).

Always branch off the latest `develop`:

```powershell
git checkout develop
git pull origin develop
git checkout -b feature/485429-integrate-user-detail-csv-import
```

> **🤖 AI Prompt:**
>
> ```text
> Create and switch to a new git branch 'feature/<issue-id>-<short-description>' from develop.
> ```

---

### Step 3: Ingest Redmine Ticket & Propose Change

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs`

This step fetches the Redmine issue description and generates the OKF planning artifacts (`proposal.md`, `specs/<capability>/spec.md`, `design.md`, and `tasks.md`) in `shraddha-specs`.

#### Option A: Interactive AI Slash Command (Recommended)

```text
/opsx:propose 485429 --store shraddha-specs
```

#### Option B: Local Script CLI

```powershell
npm run redmine 485429 -- --propose --store shraddha-specs
```

---

### Step 4: Update the Active Proposal (When Requirements Change)

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs`

Use this step to refine an **existing, active (not yet archived)** proposal/specification when requirements are clarified or changed in Redmine, instead of creating a new change. Repeat as needed before and during implementation.

#### Option A: Interactive AI Slash Command (Recommended)

```text
/opsx:update 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs
```

> **🤖 AI Prompt:**
>
> ```text
> Update change 485429-test-integrate-the-user-detail-csv-impor using --store shraddha-specs with the revised requirements: <describe change>.
> ```

#### Option B: Local Script CLI (Sync from Redmine)

To sync the latest Redmine issue description and journal comments directly into the active change's `proposal.md`:

```powershell
# Inside shraddha-specs (Central Spec Store):
npm run redmine 485429 -- --update

# Or from connected repository (shraddha-portal / shraddha):
npm run redmine 485429 -- --update --store shraddha-specs
```

#### Option C: Refreshing OpenSpec Instructions (CLI Maintenance)

If the OpenSpec CLI or instruction templates were upgraded, keep your agent instructions and workspace files up to date by running:

```powershell
openspec update
# Or force update if already on latest:
openspec update --force
```

> [!NOTE]
> Do not use `/opsx:update` or `npm run redmine <id> -- --update` on an archived change. See [Changes After Archiving](#-changes-after-archiving).

---

### Step 5: Review Shared Contract & Mock Fixtures

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs` (read-only review of generated artifacts).

Before writing code, verify the API contracts, DTO schemas, design, and acceptance criteria in the generated spec files.

```powershell
# Inspect API contracts and DTO schemas
Get-Content "D:\2025\shraddha-specs\openspec\changes\485429-*\specs\*\spec.md"

# Inspect task breakdown
Get-Content "D:\2025\shraddha-specs\openspec\changes\485429-*\tasks.md"
```

> **🤖 AI Prompt:**
>
> ```text
> Inspect the contracts in change '485429-test-integrate-the-user-detail-csv-impor' using --store shraddha-specs.
> Summarize the required HTTP endpoints, request/response DTO schemas, and GIVEN / WHEN / THEN acceptance scenarios.
> ```

If anything is wrong or missing, return to Step 4.

---

### Step 6: Apply Implementation

> **📍 Execution location:**
>
> - **Central Specs Repository:** `shraddha-specs` — run `/opsx:apply`; task checkboxes in `tasks.md` are updated here.
> - **FE Repository:** `shraddha-portal` — frontend code, mocks and tests are written here.
> - **BE Repository:** `shraddha` — backend code is written here (backend developers).

Run the implementation workflow. The AI implements contract mock fixtures, UI components, composables, and Vitest unit tests while marking completed tasks in `tasks.md`.

> [!IMPORTANT]
> **Repository Scoping Rule:** When implementing in `shraddha-portal`, edits are strictly confined to frontend files (`src/`). Never modify backend files (`Security/`, `Gateway/`) from the frontend repository.

```text
/opsx:apply 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs
```

---

### Step 7: Verify the OpenSpec Change (Optional)

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs`

Run verification after implementation and **before** archiving. This checks the implementation against the OpenSpec change artifacts (proposal, specs, tasks). It is **not** a substitute for application tests (Step 8).

```text
/opsx:verify 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs
```

> **🤖 AI Prompt:**
>
> ```text
> Verify change 485429-test-integrate-the-user-detail-csv-impor using --store shraddha-specs. Report incomplete tasks or deviations from the specs.
> ```

Fix any reported gaps (use Step 4 if the spec itself must change), then re-run.

---

### Step 8: Application-Level Validation (FE / BE)

> **📍 Execution location:**
>
> - **FE Repository:** `shraddha-portal` — all checks below.
> - **BE Repository:** `shraddha` — backend build, tests and checks per backend guidelines.

> [!NOTE]
> **OpenSpec verification vs. application testing:** `/opsx:verify` (Step 7) confirms the change artifacts and implementation agree. Step 8 confirms the application itself compiles, passes tests, and works at runtime. Both are required.

#### Checkpoint 1: Offline Mock (FE)

**1. Manual UI Inspection in Browser** — ensure `VITE_USE_MOCK_API=true` in `.env.development`:

```powershell
npm run dev
```

Navigate to your module (e.g., `http://localhost:5173/#/roles-access`). Trigger the action and verify the browser developer tools network panel shows mock responses intercepting properly.

**2. Automated Quality Gates** — all four must pass with zero warnings or errors:

```powershell
# 1. TypeScript compilation check
npm run type-check

# 2. Automated unit tests & coverage (must be >= 80%)
npm run test:coverage

# 3. Code formatting & lint rules
npm run lint

# 4. Production bundle compilation
npm run build
```

> **🤖 AI Prompt:**
>
> ```text
> Run all frontend pre-commit quality gates (vue-tsc type-check, vitest coverage, eslint linting, and vite build). If any check fails, fix the code and ensure test coverage is at least 80%.
> ```

#### Checkpoint 2: Live Backend Integration (FE, after backend is deployed)

> ⏸️ **Handoff Checkpoint:** Wait until the backend has implemented its phase and deployed to the staging/local gateway. This may happen after Step 9; it must be completed **before** Step 10 (archive).

1. Open `.env.development` and disable the mock interceptor:
   ```ini
   VITE_USE_MOCK_API=false
   ```
2. Launch dev server and verify end-to-end data flow against live API:
   ```powershell
   npm run dev
   ```

> **🤖 AI Prompt:**
>
> ```text
> Switch VITE_USE_MOCK_API to false in .env.development and run the dev server so we can smoke-test live API requests against the Gateway.
> ```

---

### Step 9: Git Commit & Push (Per Repository)

> **📍 Execution location:**
>
> - **FE Repository:** `shraddha-portal` — commit and push frontend changes.
> - **BE Repository:** `shraddha` — commit and push backend changes.
> - **Central Specs Repository:** `shraddha-specs` — commit and push updated spec artifacts/task checklist.

#### Commit Convention

Commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/) specification with an explicit Redmine issue reference (`refs #<id>` or `fixes #<id>`):

```text
<type>(<scope>): <summary> refs #<issueId>
```

**Common Examples:**

- `feat(roles): implement user import modal and csv sync composable refs #485429`
- `test(roles): add unit tests for useUserSync and UserImportModal with 95% coverage refs #485429`
- `fix(roles): add client-side 10mb file size validation on csv upload refs #485429`
- `refactor(shared): reuse DialogFooter inside UserImportModal refs #485429`

#### Push Commands

```powershell
# 1. Commit and push frontend implementation (shraddha-portal)
git add .
git commit -m "feat(roles): implement user detail csv import with mock fixtures refs #485429"
git push -u origin feature/485429-integrate-user-detail-csv-import

# 2. Commit updated task checklist in central spec repository
cd D:\2025\shraddha-specs
git add .
git commit -m "docs(specs): complete Phase 2 frontend tasks for #485429"
git push
cd D:\2025\shraddha-portal
```

Backend changes are committed and pushed the same way from the `shraddha` repository. Create the Pull Request(s) in each code repository.

> **🤖 AI Prompt:**
>
> ```text
> Stage the modified files in shraddha-portal and create a conventional commit message referencing Redmine #485429.
> ```

---

### Step 10: Archive Change

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs`

Once `/opsx:verify` passes, application-level validation (including live integration) is complete, and all FE and BE tasks are done, archive the change to merge delta specifications into canonical specs.

#### Option A: AI Slash Command

```text
/opsx:archive 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs
```

#### Option B: Terminal Command

```powershell
# 1. Validate spec consistency
openspec validate 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs

# 2. Archive change
openspec archive 485429-test-integrate-the-user-detail-csv-impor --store shraddha-specs
```

> **🤖 AI Prompt:**
>
> ```text
> Validate and archive change 485429-test-integrate-the-user-detail-csv-impor using --store shraddha-specs. Verify that all tasks are complete and promote delta specs to canonical specs.
> ```

Update and resolve the issue in Redmine (`#485429`).

---

## 🔁 Changes After Archiving

> [!IMPORTANT]
> **Once a proposal has been archived, developers should normally create a new OpenSpec change for any further modifications rather than reopening the archived proposal.**

Additional requirements, styling changes, enhancements, or bug fixes after archival should normally begin with a new proposal:

> **📍 Execution location:** **Central Specs Repository:** `shraddha-specs`

```text
/opsx:propose <issue-id> --store shraddha-specs
```

Then follow the workflow again from Step 2 (new branch in FE/BE as needed). Use `/opsx:update` or `npm run redmine <id> -- --update` only while a change is still active.

---

---

## 🎨 Frontend Coding Standards & Asset Reuse

| Category            | Standard & Approved Patterns                                                                                                                                | Anti-Patterns (Do NOT do)                                                                 |
| :------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| **Component Reuse** | Use `DialogFooter.vue`, `BaseTable.vue`, `AppButton.vue`, `ConfirmDialog.vue`, `HistoryDrawer.vue`.                                                         | Building duplicate custom dialog footers, ad-hoc buttons, or custom data tables.          |
| **Typography**      | For new or explicitly changed UI, follow `design.md` and use its Poppins role tokens; preserve existing Lato typography unless a change scopes a migration. | Adding arbitrary font sizes or tokens outside `design.md` without a documented rationale. |
| **UI Library**      | PrimeVue 4 components (`Dialog`, `FileUpload`, `ProgressBar`, `Toast`, `ToggleSwitch`, `Tag`).                                                              | Installing unapproved external UI widget libraries.                                       |
| **State & Auth**    | Reuse `useAuthStore` and `usePermissionStore`.                                                                                                              | Reading tokens directly from `localStorage` in view templates.                            |
| **Mocking**         | Define fixtures in `src/mocks/fixtures/<feature>.fixture.ts` and register in `src/mocks/mockRegistry.ts`.                                                   | Hardcoding inline mock JSON arrays inside Vue component files.                            |

---

## 🛠️ Developer Troubleshooting Guide

| Issue / Error Message                                                 | Root Cause                                        | Solution                                                                                          |
| :-------------------------------------------------------------------- | :------------------------------------------------ | :------------------------------------------------------------------------------------------------ |
| `TypeError: 'x' is possibly 'undefined'`                              | TypeScript strict null checking.                  | Use optional chaining `user?.name` or type narrowing `if (!user) return`.                         |
| Vitest: `Coverage for branches (<80%) does not meet global threshold` | Untested branch or optional prop fallback.        | Add spec tests for negative paths (e.g. invalid file extension, file size overflow, empty state). |
| PrimeVue component stub not found in Vitest                           | Missing explicit stub name in test configuration. | Add `name: 'ComponentName'` to the stub object in `global.stubs`.                                 |
| API call returns 404 in offline development                           | Endpoint not registered in mock registry.         | Add matching regex path matcher and handler to `src/mocks/mockRegistry.ts`.                       |
| Pre-commit hook blocks commit with lint error                         | Unused variables or styling discrepancies.        | Run `npm run lint` (`eslint . --fix`) to auto-fix formatting.                                     |
