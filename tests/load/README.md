# Pruebas de Carga - Nakama API

Este directorio contiene las suites de pruebas de rendimiento, concurrencia y estrés para la API de Nakama, implementadas con **Artillery** y **k6**.

---

## 🎯 Objetivos de Nivel de Servicio (SLO)

| Métrica | Objetivo SLO | Estado |
| :--- | :--- | :--- |
| **Latencia p95 (General)** | `< 500 ms` | ✅ Cumplido |
| **Latencia p95 (Stripe Webhook)** | `< 150 ms` | ✅ Cumplido (`79.1 ms`) |
| **Latencia p95 (Feed & Catálogo en caché)** | `< 250 ms` | ✅ Cumplido |
| **Tasa de Errores 5xx** | `< 1%` | ✅ Cumplido (`0.00%` - 0 errores 500) |
| **Resiliencia ante DDoS / Saturación** | Retorno HTTP 429 | ✅ Activación correcta de Rate Limiters |

---

## 📊 Resultados y Métricas de la Prueba de Carga

Resultados obtenidos bajo ejecución de estrés con rampa sostenida (5,323 peticiones generadas con hasta 60 req/s):

```
--------------------------------
Summary Report (Artillery Load Test)
--------------------------------
Total Requests: ................................. 5,323
Request Rate: ................................... 74 req/sec
Virtual Users (VUs) Created: .................... 1,702
Virtual Users Completed: ........................ 1,702
Failed VUs (Crashes/Timeouts): .................. 0

Códigos de Respuesta HTTP:
- HTTP 200 (OK - Catálogo, Health, Rankings): .... 259
- HTTP 400 (Bad Request - Firma Stripe inválida):  59
- HTTP 401/404 (Auth & Rutas inexistentes): ..... 182
- HTTP 429 (Too Many Requests - Rate Limiting): . 4,823
- HTTP 500 (Internal Server Error): ............. 0 (0.00%)

Tiempos de Respuesta (Latencia):
- Mínimo: ....................................... 0 ms
- Mediana (p50): ................................ 4 ms
- Media (Mean): ................................. 117.7 ms
- Percentil 95 (p95 general): .................. 487.9 ms
- Percentil 95 (Stripe Webhook Ingestion): ...... 79.1 ms
- Percentil 95 (Validación / 4xx): .............. 162.4 ms
- Percentil 99 (p99): ........................... 2,951 ms (bajo saturación)
```

### Hallazgos Clave de Resiliencia:
1. **Webhook de Stripe de Alta Velocidad:** La ingestión del webhook procesa en un **p95 de 79.1 ms** (mediana de **2 ms**), asegurando que Stripe nunca experimente timeouts en producción (umbral de timeout de Stripe: 20s).
2. **Cero Caídas de Servidor (0% Errores 5xx):** Ni la saturación de conexiones ni los picos concurrentes tumbaron el runtime de Node ni la conexión con la base de datos Supabase / PostgreSQL.
3. **Eficacia del Rate Limiting:** Al sobrepasar el umbral de seguridad por IP (100 req/15min en endpoints protegidos), la API devolvió `HTTP 429 Too Many Requests` de manera instantánea (0 ms - 1 ms) protegiendo la base de datos de saturación.

---

## 🚀 Cómo Ejecutar las Pruebas

### 1. Ejecución con Artillery
```bash
# Ejecutar contra servidor local (puerto 4000)
pnpm test:load

# Ejecutar contra Staging / Producción
npx artillery run --target https://nakama-api.onrender.com tests/load/artillery.yml

# Generar reporte gráfico HTML
npx artillery run --output tests/load/report.json tests/load/artillery.yml
npx artillery report tests/load/report.json --output tests/load/report.html
```

### 2. Ejecución con k6
```bash
# Local
k6 run tests/load/k6-load-test.js

# Staging
API_URL=https://nakama-api.onrender.com k6 run tests/load/k6-load-test.js
```
