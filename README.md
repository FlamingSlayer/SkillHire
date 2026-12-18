# SkillHire

SkillHire is a hiring platform that connects employers with skilled workers. The project includes a React/Vite client and an Express/MongoDB API.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB locally, or a MongoDB connection string (the API also has an in-memory development fallback)

## Run locally

1. Install client dependencies: `cd client` then `npm install`.
2. Install server dependencies: `cd ../server` then `npm install`.
3. Copy `server/.env.example` to `server/.env` and set your own secrets/configuration.
4. Start the API from `server` with `npm run dev` (or `npm start`). It listens on port 5000 by default.
5. In another terminal, start the client from `client` with `npm run dev`. Open `http://localhost:5173`.

The Vite development server proxies `/api` and `/socket.io` requests to `http://localhost:5000`.

## Environment variables

See `server/.env.example`. Never commit `server/.env` or share real credentials in GitHub issues, pull requests, or chat.

## Tests and build

From `client`, run `npm run build` to create the production client build and `npm run test:e2e` to run the Playwright browser tests. Playwright may require browser installation on a new machine; see the [Playwright installation guide](https://playwright.dev/docs/intro#installing-playwright).

## Collaborating

Use a feature branch for changes, then open a pull request for review. Avoid committing `node_modules`, `.env` files, build output, and test reports; the repository `.gitignore` excludes these.
