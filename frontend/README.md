# Faraday Tech frontend migration preview

This is the isolated Vite, React, and TypeScript application for the phased portal migration. The existing GitHub Pages entry point at `../index.html` remains unchanged and continues to host the current portal.

## Commands

- `npm install` — install the locked dependencies.
- `npm run dev` — start the preview at `/frontend/index.html`; the current portal remains available at `/`.
- `npm test` — check the 12 theme palettes and safe, versioned preference persistence.
- `npm run lint` — lint the React and test source.
- `npm run build` — run TypeScript project checks and create the static preview in `dist/`.

The preview loads no account data and has no sign-in implementation. The section links explain where a feature still lives and open the existing portal. Do not replace the root page or deploy this preview until feature parity, backend authorization, and desktop/mobile behavior have been verified.
