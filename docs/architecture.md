# Frontend architecture

React 18, TypeScript (strict), Vite, Tailwind with shadcn/Radix primitives, RTK Query, react-hook-form and Zod 4.

One app serves three audiences:

| Route                   | Audience                                                       | Auth           | Data source                                               |
| ----------------------- | -------------------------------------------------------------- | -------------- | --------------------------------------------------------- |
| `/`, `/project/:slug`   | Portfolio visitors                                             | none           | `/public/portfolio/*` with `X-Portfolio-Key` (no cookies) |
| `/booking`              | Prospects                                                      | none           | `POST /public/demo-requests`                              |
| `/login`, `/password/*` | Everyone with an account                                       | –              | `/auth/*`                                                 |
| `/dashboard/*`          | **Client Admin** (own portfolio) or **Super Admin** (platform) | session cookie | `/client/*` or `/admin/*`                                 |

`/dashboard` is a single shell: the sidebar, the landing page and every route are chosen by the **permissions** returned from `/auth/me`. A Super Admin sees _Platform → Overview, Onboarding, Tenants_; a Client Admin sees _Portfolio → Overview, Profile, Projects, Skills, Timeline, Tools, Messages, Site connection, Integration guide_. Both see _Settings → My profile, Panel_. The API enforces the same permissions independently; hiding UI is never the security boundary.

## Folder structure

```
src/
├── main.tsx                 Entry: mounts <App/>
├── app/                     Composition only (may import any feature's pages)
│   ├── app.tsx              Providers: Redux store, theme, router, toasts
│   ├── router.tsx           Every route + guards
│   ├── lazy-pages.tsx       Code-split dashboard/booking pages (public site stays light)
│   ├── navigation.ts        Sidebar config: items carry the permission they require
│   ├── store.ts             RTK store: two RTK Query caches, no hand-written slices
│   ├── guards/              RequireAuth, RequirePermission
│   ├── layouts/             PublicLayout (portfolio), DashboardLayout (sidebar, user menu, tenant banner)
│   └── pages/               DashboardHome (role-based landing), NotFound
├── features/                One folder per feature; public API = index.ts
│   ├── auth/                Session (`useSession`, `can()`), login, password pages
│   ├── portfolio/           Public site: sections, project page, footer, `config/personal.ts`
│   ├── booking/             `/booking` demo request form
│   ├── workspace/           Client Admin: overview, profile, projects, skills, timeline, tools, messages,
│   │                        site connection, integration guide
│   ├── platform/            Super Admin: overview, onboarding (kanban + table + drawer), tenants
│   ├── preferences/         Applies and saves panel preferences (provider used by the dashboard shell)
│   └── settings/            Both roles: My profile (details, email, password) and Panel settings pages
└── shared/                  No feature knowledge
    ├── api/                 `baseApi` (cookies) + `publicApi` (key, no cookies), error helpers
    ├── components/          PageHeader, states (Loading/Empty/Error/Forbidden), FormField, FileInput,
    │                        ConfirmDialog, PaginationBar, CopyField, ThemeProvider, OptionGroup, UserAvatar
    ├── config/              env (Zod-validated VITE_ vars), permissions and panel preferences (mirror the backend)
    ├── hooks/               useDebounce, useTheme
    ├── lib/                 cn, slugify, toFormData, clipboard, date formatting
    ├── types/               API envelope types
    └── ui/                  Typed shadcn/Radix primitives
```

### Rules (enforced by ESLint)

- A feature uses another feature only through its index: `import { useSession } from "@/features/auth"` (deep imports such as `@/features/auth/api` fail lint).
- No `../../` climbing: use `@/…`. Inside a feature, use `./` and `../`.
- `shared/` knows nothing about features. `app/` is the only place that composes features.
- Imports are sorted (`simple-import-sort`), type-only imports use `import { type X }`, and Prettier formats everything.

## Data flow

```mermaid
flowchart LR
  subgraph UI
    P[Page / component]
  end
  P -- "useXQuery / useXMutation" --> RQ[(RTK Query cache)]
  RQ -- "baseApi: credentials include" --> API1["/auth · /client · /admin"]
  RQ -- "publicApi: X-Portfolio-Key, no cookies" --> API2["/public/portfolio/*"]
  API1 & API2 -- "{ success, data, meta }" --> T["transformResponse: unwrap / unwrapPage"]
  T --> RQ
  M[Mutation] -- "invalidatesTags" --> RQ
```

- **Server state lives only in RTK Query.** Features inject endpoints into `baseApi`/`publicApi` (`features/*/api.ts`). `transformResponse` unwraps the envelope, so components receive plain data (`Paginated<T>` = `{ items, meta }` for lists).
- **Cache invalidation by tags**:
  - Mutations invalidate tags such as `"Project"` and `"LeadBoard"`. Every list that shows the data refetches.
  - Moving a lead refreshes the board, the table, the drawer and the dashboard KPIs together.
- **Two API clients by design**:
  - The public backend family rejects credentialed CORS, so the portfolio site calls it with `credentials: "omit"` and the publishable key header.
  - The dashboard uses cookies (`credentials: "include"`).
- **Errors**:
  - `getErrorMessage(err)` returns the backend's human message (or a network message) for toasts.
  - `getFieldErrors(err)` maps the backend's `errors[]` to form fields, so server validation shows next to the input.
- **Session**:
  - `useSession()` wraps `GET /auth/me`, returning `user`, `tenant` and `permissions`.
  - `RequireAuth` redirects a 401 to `/login`, remembering the target URL.
  - Logout resets the whole API cache, so nothing from the previous session survives.

## Forms

The pattern is `react-hook-form` + `zodResolver(schema)`, with schemas mirroring the backend rules (same lengths, URL and password policy) so most errors show before a request is made.

- Multipart forms (files) use `toFormData(values, files)`. Edits without a file send JSON.
- `FileInput` previews images with object URLs and cleans them up.
- Destructive actions always go through `ConfirmDialog`, which names the target.

### Edit mode (every form that changes existing data)

Saved data is shown read-only first. The user must choose to edit it, and leaving with unsaved changes always asks first.

| State                    | Fields                                         | Buttons                              |
| ------------------------ | ---------------------------------------------- | ------------------------------------ |
| Viewing                  | read-only (styled as values, not faded inputs) | **Edit** (plus **Close** in dialogs) |
| Editing, nothing changed | editable                                       | **Cancel**                           |
| Editing, changed         | editable                                       | **Cancel** + **Save**                |

- Cancel with changes, closing a dialog with changes, or leaving the page or tab with changes opens a "Discard changes?" or "Leave without saving?" confirmation.
- Create forms (new project, add skill, …) start in editing mode and always show their Save button.
- **Building blocks** (`shared/`):
  - `useEditMode({ dirty, onDiscard, startEditing })` returns `editing`, `edit`, `cancel`, `guard(action)`, `done()` (call after a successful save) and `discardDialog`.
  - `<EditActions>` renders the buttons; use `form={id}` when they sit in a header outside the `<form>`.
  - `<EditableFieldset editing>` wraps the fields; a disabled `<fieldset>` locks native and Radix controls alike.
  - `<DiscardChangesDialog {...discardDialog}/>` is the confirmation.
  - `FileInput readOnly` shows the current file without a picker.
  - `<UnsavedChangesGuard/>`, mounted once in the dashboard shell, blocks navigation (React Router `useBlocker`) and tab close while any form reports unsaved edits through `shared/hooks/unsaved-changes.ts`.
- **Used by**:
  - Portfolio Profile, Project editor, and the Skill, Timeline and Tool dialogs (row menu → _View details_);
  - Settings → Personal information, Sign-in email, Password, and Panel settings (_Customize_);
  - lead internal notes.

## Onboarding UI (Super Admin)

`features/platform/pages/onboarding-page.tsx`:

- **Board** (`lead-board.tsx`, `@dnd-kit/core`): the 5 pipeline columns only (New request → Contacted → Demo → Approved → Completed). Paused and closed leads are linked to the table view.
  - **Responsive:** large screens show 5 equal columns, tablets scroll columns sideways with snapping (on touch screens a swipe scrolls; hold a card to drag it), and phones get a stage switcher with one full-width list (tap a card, then move it from the drawer).
  - Dragging a card dims every column it may not move to. The allowed moves come from `lifecycle.ts`, which mirrors the backend's `lead.policy.ts`.
  - Dropping opens `StageDialog`, which collects exactly what the target stage requires: a contact note, the demo date, the demo outcome, or a reason.
  - Nothing can be dropped on _Completed_: a lead completes only when the client accepts the invitation emailed on approval.
  - Keyboard: Enter opens a card, Space starts a keyboard drag.
- **Table** (`lead-table.tsx`): sortable columns, stage filter, search and pagination. _+N more_ in a board column jumps to the table filtered to that stage.
- **Lead details** (`lead-drawer.tsx`, a `DetailPanel`):
  - request details and demo info;
  - the "Move to…" menu, listing allowed stages only;
  - for approved leads, the invitation status (sent, expires, expired) with **Resend invitation** (`invitation-status.tsx`);
  - **Activity** and **Notes** tabs (`lead-timeline.tsx`), both built on one shared composer (Ctrl/⌘ + Enter saves) and the same entry style:
    - **Activity**: log a call, email, meeting or other activity, then the append-only timeline (icon per type, who, when, stage changes as badges).
    - **Notes**: any number of private notes, pinned first, each with author and time. Pin, edit (view-first edit mode, kept mounted across tab switches) or delete (confirmed).
- **URL state**: `?view=table&stage=demo&lead=<id>` is kept in the URL, so views are shareable and survive reloads, and the browser back button closes the details panel.

### List pages and page changes

- **`useListParams`** (`shared/hooks/use-list-params.ts`) keeps search, filters, page and sort in the URL on every list page, for both roles. Filters replace the history entry. A details panel uses `openPanel` / `closePanel`, which add one, so Back closes it. Messages also keeps the open message there (`?message=<id>`), and the overview links to it.
- **Dashboard shell** (`app/layouts/dashboard-layout.tsx`): each page change sets the tab title and moves focus to `<main>`, and Back restores the scroll position. When a page updates only its search params, pass `preventScrollReset: true`, or it jumps to the top (`useListParams` already does).

### Detail panels

Every "details" view uses `shared/components/detail-panel.tsx`:

- **Layout**: it slides in from the right over half the screen (full width on phones). It has a **‹ back** button at the top left and no corner X, the content scrolls, and an optional footer stays at the bottom.
- **Closing**: back, Esc and clicking the dimmed page all call `onBack`, which can ask first when there are unsaved edits.
- **Used by**: lead details, and the Skill, Timeline and Tool panels (their footer holds the edit actions).
- **Not used by**: confirmations and one-step actions (stage change, provisioning, tenant status, key rotation), which stay centered dialogs.
- **Client invitation** (`features/booking/invite-page.tsx`, route `/invite/:token`, public):
  - The approval email links here. The page shows the workspace name, sign-in email and expiry, plus **Accept invitation**.
  - Accepting creates the workspace, completes the lead and emails the sign-in details (temporary password plus login link). The page then offers **Go to sign in**.
  - Expired, already used or withdrawn links show a clear message with Sign in and Home buttons.
  - Admins never see or hand over the password.

## Settings and panel preferences

`/dashboard/settings/profile` and `/dashboard/settings/panel` work for both roles and call `/account/*` (only ever the signed-in user's own account).

- **My profile**:
  - name, job title, phone, time zone and bio;
  - a separate card for the sign-in email, which asks for the current password;
  - the password card.
  - The old `/dashboard/account` URL redirects here.
- **Panel settings** are stored per user on the server, so they follow the user to every device:
  - theme, accent colour, corner radius, text size;
  - density (compact cards and table rows), sidebar expanded or icon-only, start page after sign-in;
  - 12/24-hour clock and reduced motion.
- **How they apply**:
  1. `PanelPreferencesProvider` (`features/preferences`) wraps the dashboard shell and reads `user.preferences` from `/auth/me`.
  2. It sets `data-accent`, `data-density`, `data-radius`, `data-font-size` and `data-motion` on `<html>`. `index.css` maps those to CSS variables (`--primary`, `--radius`, `--card-pad`, `--row-h`, root font size).
  3. The theme goes through `ThemeProvider`; dates use the profile time zone and clock via `configureDateDisplay`.
  4. Leaving the dashboard removes the attributes, so the public site keeps its own look.
- **Live preview**:
  - The Panel page applies unsaved choices across the whole dashboard (`setPreview`).
  - Save persists only the changed keys. Discard, or leaving the page, reverts.
  - The header's sidebar toggle and the user menu's theme toggle save immediately (optimistic cache update, rolled back on error).
- **Code splitting**: `features/preferences` is separate from `features/settings`, so the shell loads only the small provider and the settings pages stay lazy.

## Public site

- **Section order**: Experience, Work, Skills, About, Services, Contact (`home-page.tsx`; the menu in `site-header.tsx` must match). Sections with nothing published are left out and the numbering closes up.
- **Scrolling and focus**: `app/hooks/use-site-scroll.ts` handles new pages, `#section` links, Back/Forward and reload for every public page. Pages don't scroll themselves. Public data stays cached for the visit, so Back finds the page at its full height.
- **Link previews**: `build/link-preview.ts` reads the live profile during `npm run build` and writes the description and Open Graph tags into `index.html`, because preview crawlers don't run JavaScript. Rebuild after changing the profile. Every page, including project pages, shares the same preview. If the API can't be reached, the build warns and carries on without the tags.
- **Images**: use `fitted`/`fittedSet`/`portrait` from `features/portfolio/lib/images.ts`, never the original upload.
- **Products shipped**: counts the named products in experience descriptions, leaving out any marked "(in development)" or similar.

## Integration guide (Client Admin)

`/dashboard/integration` explains how to build a site on the public API. The page only lays out what `features/workspace/integration/guide-content.ts` says: endpoints, fields, example responses, errors and code examples.

That file mirrors the backend. When a public field, limit, error code or cache time changes there, update it in the same change. Keys are created and rotated on Site connection only; the guide never shows one.

## Adding a page

1. Write the endpoint(s) in the feature's `api.ts` (`injectEndpoints`, with tags).
2. Build the page in `features/<name>/pages/`, using `PageHeader`, the state components and `FormField`.
3. Export it from the feature's `index.ts`, then add it to `app/lazy-pages.tsx` (imported by file, so each page is its own chunk) and `app/router.tsx` under the right `RequirePermission`.
4. Add a `NAVIGATION` entry with its permission.
5. Run `npm run check`.
