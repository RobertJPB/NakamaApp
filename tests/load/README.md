# Pruebas de Carga - Nakama API

Este directorio contiene las suites de pruebas de rendimiento y estrés automatizadas para la API de Nakama, implementadas con **k6** y **Artillery**.

## Objetivos de Nivel de Servicio (SLO)

- **Latencia p95:** `< 300 ms`
- **Latencia p99:** `< 600 ms`
- **Tasa de error (HTTP 5xx / fallos de red):** `< 1%`
- **Disponibilidad mínima:** `99.9%`

---

## 1. Ejecución con k6

k6 evalúa rendimiento de alta concurrencia mediante usuarios virtuales (VUs) en escenarios por fases.

### Requisitos
Instalar k6 si no está presente:
- Windows: `winget install k6` o `choco install k6`
- macOS: `brew install k6`
- Linux: `sudo apt-key ... && sudo apt-get install k6`

### Ejecución local
```bash
# Contra servidor local
k6 run tests/load/k6-load-test.js

# Contra staging / producción
API_URL=https://nakama-api.onrender.com k6 run tests/load/k6-load-test.js
```

---

## 2. Ejecución con Artillery

Artillery simula flujos de usuario completos (navegación secuencial con pausas realistas `think`).

### Ejecución rápida con npx (sin instalación global)
```bash
# Ejecutar suite de carga
npx artillery run tests/load/artillery.yml

# Contra staging / producción
API_URL=https://nakama-api.onrender.com npx artillery run tests/load/artillery.yml
```

### Generación de reporte HTML
```bash
npx artillery run --output tests/load/report.json tests/load/artillery.yml
npx artillery report tests/load/report.json --output tests/load/report.html
```

---

## 3. Atajos npm / pnpm

Desde la raíz del repositorio:
```bash
# Ejecutar prueba de carga con Artillery
pnpm test:load
```
