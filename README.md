# Personal Website

React + TypeScript personal site with a fox-themed UI, a small projects feed, music status, and static-friendly self-hosting defaults.

## Stack

- React 19
- Vite
- TypeScript
- Zustand

## Routes

- `/` - about page
- `/projects` - GitHub repositories
## Environment

Copy `.env.example` to `.env` and fill in what you need.

All variables are read in the browser at build time:

- `VITE_LASTFM_API_KEY`
- `VITE_LASTFM_USERNAME`
- `VITE_GITHUB_USERNAME`

## Development

Install dependencies:

```bash
pnpm install
```

Run the dev server:

```bash
pnpm dev
```

Run checks:

```bash
pnpm type-check
pnpm lint
pnpm build
```

## Notes

- The nginx deployment can serve `dist/` as plain static files.
- There is no backend. Last.fm and GitHub are called from the browser, so the Last.fm key ends up in the public bundle (it only reads public listening data).
