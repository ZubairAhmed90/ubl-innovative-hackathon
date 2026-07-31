# Deploy HisaabAI UBL API on cPanel

Shared cPanel works if you have **Setup Node.js App** (CloudLinux). You need Node **18+** and permission to compile native modules (`better-sqlite3`).

## 1. Upload the backend

Upload the `backend/` folder (zip + extract is fine), e.g.:

```text
/home/YOUR_USER/hisaabai-api/
```

Do **not** put it only inside `public_html` if you can avoid it. Keep the app outside the web root when possible.

Include at least:

- `src/`
- `package.json` / `package-lock.json`
- `nest-cli.json` / `tsconfig.json`
- `app.js`
- `.env.example` (copy to `.env` on server)

Skip uploading `node_modules/`, `data/*.sqlite`, and local `dist/` (you will rebuild on the server).

## 2. Create the Node.js app (cPanel)

1. **Software → Setup Node.js App → Create Application**
2. **Node.js version:** 18 or 20  
3. **Application mode:** Production  
4. **Application root:** `hisaabai-api` (path under your home)  
5. **Application URL:** subdomain recommended, e.g. `api.yourdomain.com`  
6. **Application startup file:** `app.js`  
7. Save, then open the app and copy the **virtual environment** activation command if shown.

## 3. Environment variables (in the Node app UI)

| Variable | Example | Notes |
|----------|---------|--------|
| `NODE_ENV` | `production` | |
| `PORT` | *(leave to cPanel if it sets PORT)* | Or match what the panel assigns |
| `DATA_DIR` | `/home/YOUR_USER/hisaabai-api/data` | Writable folder for SQLite |
| `CORS_ORIGINS` | *(empty for demo)* | Or comma-separated allowed origins |

Create the data folder on the server:

```bash
mkdir -p ~/hisaabai-api/data
chmod 700 ~/hisaabai-api/data
```

## 4. Install + build (SSH or Terminal in cPanel)

```bash
cd ~/hisaabai-api

# If the Node app gave you an "Enter to the virtual environment" command, run it first.

npm install
npm run build
```

`better-sqlite3` **must** compile on the server. If `npm install` fails on native build:

- Ask host for Node app with build tools (python3, make, g++), **or**
- Use a VPS / Railway / Render instead of shared cPanel.

## 5. Start / Restart

In **Setup Node.js App**, click **Restart**.

Startup file `app.js` loads `dist/main.js` (created by `npm run build`).

## 6. Smoke test

```text
https://api.yourdomain.com/api/health
```

You should see `{ "ok": true, ... }`.

OTP (any 4–6 digits):

```bash
curl -X POST https://api.yourdomain.com/api/auth/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"phone":"+923001112233","code":"123456"}'
```

Radar:

```text
GET /api/radar/scan?lat=24.8605&lng=67.0092&radiusMeters=2000
Header: x-user-id: <userId from OTP response>
```

## 7. Point the mobile app at production

Set the public API base (must end with `/api`):

```bash
# in app root, then OTA or rebuild
EXPO_PUBLIC_API_URL=https://api.yourdomain.com/api
```

Example `.env` / EAS env for preview:

```text
EXPO_PUBLIC_API_URL=https://api.yourdomain.com/api
```

Then publish OTA (`npm run update:preview`) or rebuild the APK so devices stop using LAN `localhost`.

## Checklist

- [ ] Node 18+ app created; startup file = `app.js`
- [ ] `npm install` + `npm run build` succeeded on server
- [ ] `DATA_DIR` writable; SQLite created under it
- [ ] `/api/health` returns OK over HTTPS
- [ ] App `EXPO_PUBLIC_API_URL` updated + OTA/rebuild
- [ ] Phone can reach API (no local-only firewall)

## Common failures

| Symptom | Fix |
|---------|-----|
| `Cannot find module './dist/main'` | Run `npm run build` in app root |
| `better-sqlite3` / `node-gyp` error | Host lacks compile tools; need VPS or ask host |
| 502 / app won’t start | Check Node logs in cPanel; confirm `PORT` |
| App still hits old LAN API | Missing `EXPO_PUBLIC_API_URL` on the build/OTA |
| DB resets / permission denied | Fix `DATA_DIR` ownership (`chmod 700`, correct user) |
