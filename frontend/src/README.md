# Frontend — KPIs (React + Vite + Recharts)

Interfaz web para consultar y visualizar KPIs de ventas. Se conecta al **webhook de n8n** (`etl_ibmi_kpis`) que procesa datos desde Postgres.

## 🚀 Requisitos

- **Node.js 18+** (LTS recomendado)
- n8n corriendo con el workflow `etl_ibmi_kpis` en modo **Active**
- Endpoint accesible:
  - Test: `http://localhost:5678/webhook-test/etl-ibmi-kpis`
  - Producción: `http://localhost:5678/webhook/etl-ibmi-kpis`

## ⚙️ Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores:

```env
VITE_N8N_BASE_URL=http://localhost:5678
VITE_N8N_API_KEY=
VITE_CHATBOT_URL=http://localhost:5678/webhook/etl-chatbot

Nota: Nunca subas .env a Git. Versiona solo .env.example.

📂 Estructura principal

src/IBMiApp.jsx → Componente principal con filtros, botón “Actualizar KPIs (n8n)”, tarjetas resumen, gráficos y chatbot.

src/fetch-service.js → Cliente que hace las llamadas al webhook (fetchKpis(params)), con timeout y reintentos.

src/main.jsx / App.jsx → Bootstrap de React (Vite).

▶️ Ejecución en desarrollo
cd frontend
npm install
npm run dev

Abrir: http://localhost:5173

🛠️ Build de producción
npm run build
npm run preview

Esto genera la carpeta dist/ lista para desplegar en un servidor estático (NGINX, Vercel, Netlify, etc).

✅ Prueba rápida del backend

Antes de abrir el frontend, valida que el webhook funciona:
cd ..\scripts
.\test_kpis.ps1 -Country "EEUU" -City "Miami"


Deberías recibir un JSON con kpis_json.

🧩 Errores comunes

CORS bloqueado → configura CORS en n8n o en el proxy que expone el webhook.

401/403 → falta API Key o JWT → definir en .env y en fetch-service.js.

Timeout → n8n tarda demasiado → revisar índices en la tabla y performance de DB.

📊 Librerías usadas

React

Vite

Recharts

shadcn/ui
 (opcional para componentes UI)

🔒 Seguridad recomendada

Usar VITE_N8N_API_KEY y validarla en n8n.

Restringir Access-Control-Allow-Origin al dominio del frontend.

No exponer datos sensibles en logs ni en el navegador.

Notas de uso (rápidas)

Define en tu .env (Vite):
VITE_N8N_BASE_URL=http://localhost:5678
VITE_N8N_ENDPOINT=/webhook/etl-ibmi-kpis   # usa /webhook-test/... si estás en modo test
VITE_N8N_API_KEY=                          # opcional

En IBMiApp.jsx:
import { fetchKpis } from "./fetch-service";

// ...
const data = await fetchKpis({
  country: "EEUU",
  city: "Miami",
  date_from: "2023-01-01",
  date_to: "2025-12-31",
  series_granularity: "month",
  limit_top: 5,
});
// setKpis(data);

```
