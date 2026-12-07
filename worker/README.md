# Put THRYVONIX AI online — from your phone

You need a **free Cloudflare account**. You do **not** need to buy an AI API key, paste any secret, install an app, or run a server for GitHub Pages. This PR cannot activate your Cloudflare account for you; the chat becomes live after these steps.

## 1. Create the Worker

1. Open **https://dash.cloudflare.com/** in your phone browser and sign in.
2. Open **Workers & Pages** (sometimes under **Compute & AI**).
3. Tap **Create → Worker → Start with Hello World**. Name it **thryvonix-ai** and deploy it.
4. Open your Worker and tap **Edit code**. If the editor is hard to use, turn on your browser's **Desktop site** option.
5. In GitHub, open this repository's **worker/src/index.js**. Open **Raw** and copy **the whole file**.
6. Return to Cloudflare. Replace the Hello World code with that file, then tap **Deploy**. Keep it as a JavaScript **module Worker**; do not paste it into the website HTML.

## 2. Give it the built-in AI connection

1. In the Worker, open **Settings → Bindings → Add binding** (the dashboard may show a separate **Bindings** tab).
2. Choose **Workers AI**.
3. Set the binding name to **AI**, in capital letters.
4. Save and deploy again if asked. Accept Cloudflare's Workers AI terms if prompted.
5. Copy the Worker's public address. It looks like `https://thryvonix-ai.YOUR-SUBDOMAIN.workers.dev`.

**No secret/API key belongs in the code.** The AI binding uses your signed-in Cloudflare account internally. Keep the Workers **Free** plan if you want to stay within its free allocation. Do not enable paid usage just to complete this setup.

## 3. Connect GitHub Pages — one edit

1. On GitHub, open **THRYVONIX → index.html → Edit** (pencil).
2. Near the top, find this exact line:

   ```js
   const AI_API_URL = "";
   ```

3. Paste your actual Worker address between the quotes. Example shape only:

   ```js
   const AI_API_URL = "https://thryvonix-ai.YOUR-SUBDOMAIN.workers.dev";
   ```

   Replace `YOUR-SUBDOMAIN` with **your own copied address**. Do not paste an account ID, token, secret, GitHub Pages URL, or Cloudflare dashboard URL. Do not change the variable's name.
4. Commit the edit to the branch that publishes GitHub Pages (usually `main`). If you made it on another branch, merge that change to the publishing branch.
5. Wait for the Pages deployment in GitHub **Actions** to finish. Then refresh your published site, not an old preview tab. No local build is needed for this URL edit.

## 4. Test on the actual site

1. Visit **https://artist251w-collab.github.io/THRYVONIX/**.
2. Tap **Start Experience**, then **Talk to Robot** near the top.
3. Tap **Connect AI**. It should say **AI CONNECTED**.
4. Choose **Atlas**, **Forge**, **Sage**, **Muse**, or **Orbit**, then ask a short question.
5. Listen to the browser's spoken answer. Use **Voice** to choose an installed voice if you want a different male voice. Some devices do not provide one.
6. Tap **Use Microphone** to ask one question aloud. Allow microphone permission if you want to use it. Typing works without microphone permission.
7. The separate floating **AI Chat · THRYVONIX** panel uses the same Worker for general chat. Its read-aloud control uses the same voice preference.

## If something does not work

- **Opening the Worker address directly says forbidden:** expected. It deliberately rejects requests without the exact website `Origin`. Test from the published GitHub Pages site instead.
- **Local guide / AI not connected:** check the copied `AI_API_URL`, the capital **AI** binding, and that you pressed Deploy after editing the Worker. Clear your browser's cached site if necessary.
- **Works on the published site but not localhost/Arena/a fork/custom domain:** expected. Only `https://artist251w-collab.github.io` is allowed. This is an exact origin check, not a path check. The same account's other Pages paths share that browser origin.
- **Free allowance resting:** Workers AI currently includes a free daily allocation (documented as 10,000 Neurons/day), not unlimited requests. It is shared across your account and all five modes. Cloudflare's daily AI allocation resets at **00:00 UTC**. The site displays a friendly notice and offers local portfolio answers. Other transient limits can also occur; try later.
- **No male voice / silence:** choose a voice available on the device, check volume and the browser's sound permissions, and tap Start Experience again after a reload. A website cannot install voices or force sound permission. Microphone support varies, especially in embedded browsers; try Safari/Chrome in a full tab or type.
- **Cloudflare offers a paid plan/model:** this code uses `@cf/meta/llama-3.2-3b-instruct`, a text model listed in the Workers AI pricing catalog under the free allocation, not a paid-only frontier model. Stay on Free and check the current Cloudflare terms before enabling billing.

## What the code protects

- Exact allowed origin on **every** route and preflight; no wildcard CORS and no cookie credentials.
- At most the **last 6 messages** reach the model. Each retained message must be 1–500 characters. The request stream is capped at 16 KiB, even without a Content-Length header.
- Client `system` messages and unknown assistant IDs are rejected. The Worker creates its own system prompt.
- Short model output (`max_tokens: 160`), capped to 500 characters; friendly quota/service errors. The frontend has cancellation/timeouts and explicit local fallback.
- No message database, secret keys, prompt logging, or hard-coded credentials. Cloudflare and the browser's speech services may process data under their own policies. Do not share sensitive information.

**Important security limitation:** an Origin/CORS check blocks other browser origins; it is **not authentication**. Non-browser clients can forge an Origin header and consume quota. Keep billing off, monitor Cloudflare usage, and add platform abuse/rate protections before a high-traffic launch. This small Worker does not promise a global rate limiter or unlimited free service.

The five assistants are **five prompt modes on one model**, not five independent AI agents or autonomous tools. They cannot browse, run code, send messages for you, or answer every request correctly.

## Optional computer/terminal deployment

`wrangler.toml` sets the same AI binding automatically:

```sh
cd worker
npm install
npx wrangler login
npm run deploy
```

Wrangler handles its own login. Never copy its authentication data into Git, the webpage, or chat. Local `.wrangler/` and `.dev.vars` files are ignored.

## API (both chat UIs use this)

- `GET /api/assistant/status` → `{ "mode": "ai" }` if the binding exists. This is configuration status, not a billable model test or proof of remaining quota.
- `POST /api/assistant` with JSON `{ "messages": [{"role":"user","content":"Hello"}], "agent":"general" }` → `{ "mode":"ai", "reply":"...", "agent":"general" }`.
- Allowed agents: `general`, `code`, `study`, `creative`, `portfolio`.
- `429` / `free_limit_reached`: daily allowance or limit error. `503`: missing binding or unavailable model. All allowed-origin errors include CORS headers so the page can fall back.

References checked for model/free allocation: Cloudflare's [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and its [source documentation](https://github.com/cloudflare/cloudflare-docs/blob/production/src/content/docs/workers-ai/platform/pricing.mdx). Pricing and dashboard labels may change. No live Cloudflare account/model was used during automated tests.
