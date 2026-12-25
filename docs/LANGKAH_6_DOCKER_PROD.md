# Langkah 6: Docker Production Hardening

## Overview

Langkah ini mengubah aplikasi dari lingkungan development menjadi **production-ready** dengan:
- Multi-stage Docker builds (backend & frontend)
- Nginx sebagai reverse proxy + static file server
- Docker Compose terpisah antara development (`docker-compose.dev.yml`) dan production (`docker-compose.prod.yml`)
- Security headers, Gzip compression, resource limits
- Health checks di semua service
- Non-root container users

---

## File Yang Dibuat / Diubah

| File | Keterangan |
|------|-----------|
| `backend/Dockerfile` | Multi-stage production build backend |
| `frontend/Dockerfile` | Multi-stage production build frontend (Nginx) |
| `frontend/nginx/default.conf` | Nginx config (security headers + gzip + proxy API) |
| `docker-compose.prod.yml` | Stack production (port 80) |
| `.env.production` | Template environment variables production |

---

## Arsitektur Production

```
Internet
   │
   ▼
┌──────────────┐
│  Nginx :80   │  ← Static files Vue SPA
│  (frontend)  │  ← Reverse proxy /api/
└──────┬───────┘
       │ proxy_pass
       ▼
┌──────────────┐
│  Express :4000│  ← REST API
│  (backend)   │
└──────┬───────┘
       │ prisma
       ▼
┌──────────────┐
│ PostgreSQL 16 │  ← Database (tidak di-expose ke host)
└──────────────┘
```

---

## Deploy ke Production

### 1. Siapkan Environment Variables Production

```bash
cp .env.example .env.production
nano .env.production
```

**WAJIB ganti:**
- `POSTGRES_PASSWORD` → password kuat (min 20 karakter, kombinasi huruf/angka/simbol)
- `JWT_SECRET` → random string panjang:
  ```bash
  openssl rand -hex 64
  ```

### 2. Build & Jalankan Stack Production

```bash
# Build image production
docker compose -f docker-compose.prod.yml --env-file .env.production up --build -d

# Cek status
docker compose -f docker-compose.prod.yml ps

# Monitor logs
docker compose -f docker-compose.prod.yml logs -f
```

### 3. Verifikasi Production

```bash
# Health check (port 80)
curl http://localhost/api/health

# Buka browser
open http://localhost
```

### 4. Hentikan & Bersihkan

```bash
# Hentikan tanpa hapus volume data
docker compose -f docker-compose.prod.yml down

# Hentikan DAN hapus semua volume (HATI-HATI: data DB hilang!)
docker compose -f docker-compose.prod.yml down -v
```

---

## Fitur Multi-Stage Build

### Backend (`backend/Dockerfile`)

```
Stage 1 (builder): node:22-alpine
  ├── npm ci (semua deps termasuk devDeps)
  ├── npx prisma generate
  └── npm run build (TypeScript → dist/)
      └── npm prune --production

Stage 2 (runner): node:22-alpine
  ├── dumb-init (proper PID 1 signal handling)
  ├── USER node (non-root)
  └── COPY dist/, node_modules/, prisma/ dari builder
```

**Keuntungan:**
- Image final tidak mengandung TypeScript, tsx, atau devDependencies
- Ukuran image jauh lebih kecil (~200MB vs ~500MB)
- Non-root user meningkatkan keamanan

### Frontend (`frontend/Dockerfile`)

```
Stage 1 (builder): node:22-alpine
  ├── npm ci
  └── npm run build (Vite → dist/)

Stage 2 (runner): nginx:alpine-slim
  └── COPY dist/ → /usr/share/nginx/html
```

**Keuntungan:**
- Node.js tidak ada di image final
- Hanya Nginx + static files
- Ukuran image ~30MB

---

## Nginx Configuration

File: `frontend/nginx/default.conf`

**Fitur yang dikonfigurasi:**

| Fitur | Detail |
|-------|--------|
| **Gzip** | Level 6, threshold 1KB, semua text/JS/CSS/SVG |
| **SPA Support** | `try_files $uri $uri/ /index.html` |
| **API Proxy** | `/api/` → `http://backend:4000/api/` |
| **Cache Assets** | JS/CSS/image cache 1 tahun (`immutable`) |
| **X-Frame-Options** | `SAMEORIGIN` (cegah clickjacking) |
| **X-Content-Type** | `nosniff` (cegah MIME sniffing) |
| **X-XSS-Protection** | `1; mode=block` |
| **Referrer-Policy** | `strict-origin-when-cross-origin` |
| **Server Tokens** | `off` (sembunyikan versi Nginx) |

---

## Perbedaan Development vs Production

| Aspek | Development (`docker-compose.dev.yml`) | Production (`docker-compose.prod.yml`) |
|-------|------------|-----------|
| Backend source | Bind mount + `tsx watch` | Compiled `dist/server.js` |
| Frontend source | Bind mount + Vite HMR (`:5173`) | Nginx static files (`:80`) |
| `/api` routing | Vite dev server proxy | Nginx reverse proxy |
| DB port ke host | Di-expose (`:5434`) | Tidak di-expose |
| Restart policy | `unless-stopped` | `always` |
| Hot reload | ✅ | ❌ |
| Source maps | ✅ | ❌ |
| Non-root user | ❌ | ✅ |
| Gzip | ❌ | ✅ |
| Resource limits | ❌ | ✅ (Memory & CPU) |
| Log rotation | ❌ | ✅ (`max-size` & `max-file`) |

---

## Troubleshooting

### Backend gagal connect ke DB

```bash
# Cek log backend
docker compose -f docker-compose.prod.yml --env-file .env.production logs backend

# Cek apakah migration sudah jalan
docker compose -f docker-compose.prod.yml --env-file .env.production logs migrate

# Jalankan migration manual
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm migrate \
  sh -c "npx prisma migrate deploy"
```

### Image build error

```bash
# Build ulang tanpa cache
docker compose -f docker-compose.prod.yml --env-file .env.production build --no-cache

# Lihat detail error
docker compose -f docker-compose.prod.yml --env-file .env.production build --progress=plain
```

### Reset database production (hati-hati!)

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production down -v
docker compose -f docker-compose.prod.yml --env-file .env.production up --build -d
```

---

## Checklist Sebelum Deploy Production

- [ ] `POSTGRES_PASSWORD` sudah diganti (bukan default)
- [ ] `JWT_SECRET` sudah diganti dengan nilai acak panjang
- [ ] File `.env.production` tidak di-commit ke git
- [ ] SSL/TLS dikonfigurasi (HTTPS) — butuh Nginx + Certbot / Caddy di luar Docker
- [ ] Backup database dikonfigurasi
- [ ] Monitoring/alerting dikonfigurasi (opsional: Uptime Robot, etc.)
