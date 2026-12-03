# Deploy client + API separately on Render

## Why `/api/menu` fails on the frontend URL

`https://sm-foods-frontend.onrender.com` is a **static site** (HTML/JS/CSS only).

- Locally: Vite proxies `/api` → `http://127.0.0.1:3000`
- On Render static: **`/api` does not exist** → 404

The browser must call your **API Web Service**, for example  
`https://sm-foods-server.onrender.com/api/menu`.

## Step 1 — API (Web Service)

| Setting | Value |
| --- | --- |
| Build | `npm install` |
| Start | `npm run start:api` |

Environment:

| Key | Value |
| --- | --- |
| `API_ONLY` | `1` |
| `CORS_ORIGINS` | `https://sm-foods-frontend.onrender.com` |
| `MONGODB_URI` | (optional) MongoDB Atlas URI |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SECRET` | Admin login |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | (optional) |

Open `https://YOUR-API.onrender.com/api/menu` — you should see JSON.

## Step 2 — Client (Static Site)

| Setting | Value |
| --- | --- |
| Build | `npm install && npm run build:client` |
| Publish directory | `dist/client` |

Environment (required **before** build):

| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://sm-foods-server.onrender.com` (no trailing slash) |

After changing `VITE_API_URL`, **manual redeploy** so Render rebuilds the site.

## Admin panel (Static Site)

| Setting | Value |
| --- | --- |
| Build | `npm install && npm run build:admin` |
| Publish directory | `dist/admin` |

Optional env: `VITE_API_URL=https://sm-foods-server.onrender.com`

Default login: `admin@smfoods.in` / `smfoods@2026` (override with server env).

## Rider / delivery panel (Static Site)

| Setting | Value |
| --- | --- |
| Build | `npm install && npm run build:delivery` |
| Publish directory | `dist/delivery` |

Demo riders: `ravi@smfoods.in` or `anil@smfoods.in` / `rider@2026`.

## API — allow all frontends (CORS)

On **sm-foods-server**, set:

`CORS_ORIGINS` = `https://sm-foods-frontend.onrender.com,https://sm-foods-admin.onrender.com,https://sm-foods-delivery.onrender.com`

(Or leave unset — defaults include these three when `API_ONLY=1` on Render.)

## One URL (optional)

Use a single **Web Service** instead of a static client:

- Build: `npm install && npm run build`
- Start: `npm start`
- Menu: `https://your-app.onrender.com/api/menu`