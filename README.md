# Licorería Drew Grand Reserve (Vue + Node)

Réplica del proyecto `licoreria-kn` desarrollada con **Vue 3 (Vite)** en el frontend y **Node/Express + PostgreSQL** en el backend, manteniendo la misma base de datos y el mismo diseño visual.

## Estructura
- `frontend/` - App Vue 3 + Vite
- `backend/` - API Express (misma lógica y BD del proyecto original)
- `BDD/` - Script SQL de la base de datos

## Requisitos
- Node.js 18+
- PostgreSQL (misma BD usada por el proyecto original)

## Configuración
### Backend
Crear `backend/.env`:
```env
DB_URL=postgres://usuario:password@host:5432/licoreria
PORT=3001
NODE_ENV=development
```

### Frontend
Opcional `frontend/.env`:
```env
VITE_API_URL=http://localhost:3001
```

## Ejecución
Backend:
```bash
cd backend
npm install
npm run dev
```
Frontend:
```bash
cd frontend
npm install
npm run dev
```

## Credenciales
- Administrador: `Admin` / `admin`
- Vendedor: `Vendedor` / `vendedor`

## Notas
- El frontend consume la API bajo `/api` (proxy de Vite en desarrollo).
- Se reutiliza la misma base de datos y esquema (`BDD/LicoreriaBDD.sql`).
