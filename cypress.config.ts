import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    // Run against `npm run build && npm start`, not `npm run dev`: Turbopack's dev-mode
    // Fast Refresh client interferes with React's click handlers on a second same-URL
    // cy.visit() within one spec run (click lands, but no state update happens) -- a
    // dev-server-only quirk that disappears against a production build.
    baseUrl: "http://localhost:3000",
    supportFile: false,
  },
});
