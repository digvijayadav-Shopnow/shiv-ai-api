# Shiv AI — Personal AI Assistant

A mobile-friendly personal assistant website made with plain HTML, CSS and JavaScript. Host the frontend free on GitHub Pages and connect it to a Cloudflare Worker that keeps your Gemini API key private.

## Features

- AI chat powered by Gemini through a server-side Cloudflare Worker
- Voice-to-text input (browser support and microphone permission required)
- Dashboard with task and note counts
- Tasks and notes saved in the browser's local storage
- Study, business, finance and regulatory-research prompt shortcuts
- Responsive layout for Android phones, tablets and laptops
- Installable PWA shell and basic static-file offline cache

## Folder structure

```text
shiv-ai/
├── index.html
├── styles.css
├── app.js
├── manifest.webmanifest
├── service-worker.js
├── assets/
│   └── icon.svg
└── worker/
    ├── wrangler.toml
    └── src/
        └── index.js
```

## Part A — Publish the website on GitHub Pages

1. Sign in to GitHub and create a **public** repository named `shiv-ai` (or another name you prefer).
2. Upload the website files and folders from this ZIP. Keep `index.html` in the repository root. You can upload `worker/` too, but it is not needed by Pages.
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait for GitHub Pages to publish. Your site URL will look like `https://YOUR-USERNAME.github.io/shiv-ai/`.

GitHub Pages hosts only static frontend files. It does not safely store API keys or run the AI backend.

## Part B — Create a Gemini API key

1. Open Google AI Studio: https://aistudio.google.com/app/apikey
2. Sign in and create an API key. Check Google's current terms, supported models and billing/usage limits for your account.
3. Copy the key temporarily. **Do not paste it into `app.js`, `index.html`, GitHub, a public issue, or a message.**

## Part C — Deploy the secure AI backend on Cloudflare Workers

You need a free Cloudflare account and Node.js/npm on a laptop or desktop for the easiest setup. Cloudflare's dashboard and CLI labels can change.

1. Install Node.js from https://nodejs.org/ if it is not already installed.
2. Open a terminal in the `worker` folder.
3. Install Wrangler and sign in:

   ```bash
   npm install -D wrangler
   npx wrangler login
   ```

4. Add your Gemini key as a **Worker secret**:

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   ```

   Paste the key only into the terminal prompt. Do not put it in `wrangler.toml`.

5. Deploy:

   ```bash
   npx wrangler deploy
   ```

6. Wrangler prints a Worker URL similar to `https://shiv-ai-api.YOUR-SUBDOMAIN.workers.dev`. Keep that URL.

You can change the model in `worker/wrangler.toml` using a model currently available to your Gemini API account. The included default is `gemini-2.5-flash`; check Google's model documentation if it is unavailable.

## Part D — Connect your website

1. Open your published Shiv AI website.
2. Tap **Settings & setup** in the left menu (on mobile, open the ☰ menu first).
3. Paste your Cloudflare Worker URL into the field.
4. Tap **Test connection**. It should report that the service is reachable.
5. Tap **Save settings**. Start a new chat and send a message.

## Android usage

- Open your GitHub Pages URL in Chrome.
- Use the browser menu → **Add to Home screen** (or **Install app**, if shown).
- Allow microphone permission to use voice input. Voice transcription depends on browser/device support and may require an internet connection.

## Important security and privacy notes

- The Gemini key belongs only in Cloudflare Worker secrets.
- This starter uses permissive CORS (`*`) so the GitHub Pages site can call the Worker. For a personal deployment, restrict `Access-Control-Allow-Origin` in `worker/src/index.js` to your exact GitHub Pages origin after publishing.
- The Worker has no user login or per-user rate limiting in this starter. Do not publish the Worker URL widely; add authentication/rate limiting before exposing it to the public.
- Chats are held in the current browser tab's memory and are not saved to a database. Tasks and notes are saved in local storage on that device only. Clearing browser data can remove them.
- Do not send passwords, OTPs, card details, banking PINs or other secrets.
- AI usage may be subject to provider limits or charges. Review the current Gemini API pricing and terms before use.
- This project does not automatically browse the internet, send emails, access your accounts, or execute external actions. Those need separate integrations and explicit permissions.

## Troubleshooting

- **“AI connection is not configured”** — set the Worker URL in Settings & setup.
- **Test connection fails** — check that the Worker is deployed and the URL ends in `.workers.dev`; test `YOUR_WORKER_URL/health`.
- **AI returns 401/403** — check the Gemini key secret and provider project permissions.
- **AI returns 404 model not found** — update `GEMINI_MODEL` to a model currently available to your API key, then redeploy.
- **AI returns 429** — you may have reached a provider quota/rate limit; check your account usage.
- **Microphone does not work** — use HTTPS in Chrome and allow microphone permission.

## Customising the site

- Change the assistant name in `index.html` and page metadata.
- Change colours in the `:root` variables at the top of `styles.css`.
- Add more assistant shortcuts by adding buttons with a `data-prompt` attribute.
