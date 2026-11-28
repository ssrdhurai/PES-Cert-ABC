# PadhiOrugallu Exam Simulator (PES)

**NCC Cert ABC Exam Portal — PI & ANO Subjects**  
Prepared by **10 Telangana Bn NCC, Warangal Gp**

Full-stack architecture supporting simultaneous multi-cadet logins from different phones with centralized subject-wise and chapter-wise progress tracking:
- **Frontend:** React + TypeScript + Vite + Tailwind CSS (Netlify-ready)
- **Backend:** Python Django + Django REST Framework + PostgreSQL (Render-ready)

---

## Local Development

### 1. Start the Django Backend (`http://localhost:8000`)
```bash
python -m venv .venv
.\.venv\Scripts\activate
pip install -r backend/requirements.txt
python backend/manage.py migrate
python backend/manage.py seed_pes_data
python backend/manage.py runserver 0.0.0.0:8000
```

### 2. Start the React Frontend (`http://localhost:5173`)
```bash
npm install
npm run dev
```

---

## Demo Credentials

### Cadets (`/`)
- **Cdt. Arjun Reddy:** Regt No `TS2026SDA1001` | PIN `1234`
- **Cdt. Priya Sharma:** Regt No `TS2026SWA1002` | PIN `5678`

### Staff & Admins (`/admin/login`)
- **Super Admin (All PI + ANO):** `superadmin` / `SuperAdmin@10T`
- **PI Admin (PI Subjects Only):** `pi_staff` / `PIStaff@10T`
- **ANO Admin (ANO Subjects Only):** `ano_officer` / `ANO@10T`

---

## Production Deployment

### Part A: Deploy Django Backend + PostgreSQL on Render
1. Push this repository to GitHub/GitLab.
2. In **Render**, click **New → Blueprint** and select your repository. Render will automatically detect `render.yaml` and provision:
   - `pes-postgres` (Free PostgreSQL database)
   - `pes-backend-api` (Python Web Service with `rootDir: backend`, `buildCommand: ./build.sh`, `startCommand: gunicorn pes_backend.wsgi:application --bind 0.0.0.0:$PORT`).
3. Once deployed, copy your Render backend URL (e.g., `https://pes-backend-api.onrender.com`).

### Part B: Deploy React Frontend on Netlify
1. In **Netlify**, click **Add new site → Import an existing project** and connect your repository.
2. Build settings are auto-detected from `netlify.toml` (`npm run build`, publish directory `dist`, SPA redirect `/* -> /index.html 200`).
3. Add the **Environment Variable** in Netlify (**Site configuration → Environment variables**):
   - `VITE_API_BASE_URL` = `https://pes-backend-api.onrender.com/api/v1`
4. Deploy the site and copy your Netlify URL (e.g., `https://your-pes-portal.netlify.app`).

### Part C: Link CORS on Render
1. Go back to **Render → `pes-backend-api` → Environment**.
2. Set `FRONTEND_URL` = `https://your-pes-portal.netlify.app` (no trailing slash).
3. Save & redeploy (or restart) the Render service.
