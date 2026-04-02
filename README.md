# ShushRX Chatbot (Single-File Widget)

This repo contains a Vite + React app that renders the chatbot from one file:

- `src/components/ShushRXChatbotWidget.tsx`

## 1) Test locally (fastest)

### Prerequisites

- Node.js 18+
- npm 9+

### Run

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite (usually `http://localhost:5173`).

## 2) Test a production build locally

```bash
npm run build
npm run preview
```

Then open the preview URL (usually `http://localhost:4173`).

## 3) Put it on your website

### Option A (recommended): Deploy as a small app and iframe it

1. Build the app:

```bash
npm run build
```

2. Upload the generated `dist/` folder to your host (Vercel, Netlify, Cloudflare Pages, S3, etc.).
3. Embed it on your site:

```html
<iframe
  src="https://YOUR-DEPLOYED-URL"
  title="ShushRX Assistant"
  style="width:100%;max-width:560px;height:760px;border:0;"
  loading="lazy"
></iframe>
```

### Option B: Integrate directly into an existing React site

Copy the component file into your app and render:

```tsx
import { ShushRXChatbotWidget } from './components/ShushRXChatbotWidget';

export default function Page() {
  return <ShushRXChatbotWidget />;
}
```

## 4) Quick troubleshooting

- If `npm install` fails due to registry restrictions, retry from a network with npm access.
- If the chat UI appears but messages do not send, ensure JavaScript is enabled and no browser extensions are blocking scripts.
- If iframe embedding is blocked, check your host's security headers (CSP / `X-Frame-Options`).
