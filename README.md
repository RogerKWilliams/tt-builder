# TT Builder — Transition Tree

Browser-based Transition Tree builder for Theory of Constraints practitioners.
Part of the [TP Tool Suite](https://tp-tools-suite.vercel.app) — a set of tools
covering Scheinkopf's Thinking Process methodology.

**Live tool:** https://tt-builder.vercel.app

## What it does

TT Builder helps you sequence the concrete actions needed to achieve an
intermediate objective. Each step records the need being addressed, the action
taken, the expected effect, and any reservations or assumptions about why the
step should work.

## Privacy

Your work is stored only in your browser's local storage. Nothing is sent to
any server. Use Export to back up your work to JSON files.

## Local development

```bash
npm install
npm run dev      # Vite dev server
npm test         # Run test suite (vitest)
npm run build    # Production build to dist/
```

Requires Node 20+.

## Deployment

This repo is configured for Vercel deployment. Push to the main branch and
Vercel auto-builds and deploys to https://tt-builder.vercel.app.

## License

MIT — see [LICENSE](./LICENSE).

## About

Personal educational project by Roger Williams. Not affiliated with Gartner;
views are my own. Shared as-is for educational use. Issues welcome via GitHub;
no support timeline is promised.
