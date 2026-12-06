# Architecture

MOTORVERSE is a Vite/React/TypeScript single-page application with hash navigation. Catalog records are typed in `src/data/catalog.ts`; browser demonstrations use localStorage.

The V5 inventory model separates demonstration catalog records from authorized local inventory. Public prices are hidden and catalog quantities default to zero.

```mermaid
flowchart LR
  Browser --> SPA[React SPA]
  SPA --> Catalog[Vehicle Catalog]
  SPA --> Sourcing[Find My Car]
  SPA --> Appointments[Appointment Requests]
  SPA --> Requests[My Requests]
  SPA --> Showroom[Image/3D Showroom]
  SPA --> Configurator[Vehicle Configurator]
  SPA --> LocalStorage
  SPA -. development .-> API[Express API]
  API -. production future .-> Postgres[(PostgreSQL)]
  API -. production future .-> Media[Secure Media Storage]
  API -. production future .-> Payment[Hosted Payment]
```
