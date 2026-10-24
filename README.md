# Portfolio Web

The public portfolio (`/`), the demo booking form (`/booking`), and the role-based dashboard (`/dashboard`) for Client Admins and Super Admins.

Built with React 18, TypeScript, Vite, Tailwind/shadcn, RTK Query, react-hook-form and Zod.

## Run locally

```bash
cp .env.example .env     # VITE_API_URL + VITE_PUBLIC_PORTFOLIO_KEY (key printed by the backend seed / cli:tenant-key)
npm install
npm run dev              # http://localhost:5173 (backend expected on :4000)
```

With the backend seeded (`npm run db:seed` in `backend/`):

| URL                             | Sign in as                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------- |
| http://localhost:5173/          | – (portfolio of the key's tenant)                                                                  |
| http://localhost:5173/booking   | – (creates a lead)                                                                                 |
| http://localhost:5173/dashboard | `client@demo.local` → workspace · `admin@demo.local` → platform console (password `DemoPassw0rd!`) |

## Scripts

|                               |                                                                      |
| ----------------------------- | -------------------------------------------------------------------- |
| `npm run dev`                 | Vite dev server                                                      |
| `npm run check`               | typecheck + ESLint (type-aware, architecture rules) + Prettier check |
| `npm run build`               | typecheck + production build (`dist/`)                               |
| `npm run lint:fix` / `format` | autofix                                                              |

Architecture, data flow and conventions: [docs/architecture.md](docs/architecture.md).
