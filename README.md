# Plataforma de Cursos con Progreso y Certificados

Proyecto de microservicios (NestJS) para vender cursos en video, controlar el avance de los alumnos y emitir certificados verificables.

## Servicios

| Servicio | Puerto | Estado |
|---|---|---|
| identity | 3001 | Listo |
| catalog | 3002 | Listo |
| enrollments | 3003 | Pendiente |
| assessments | 3004 | Pendiente |
| payments | 3005 | Pendiente |
| certificates | 3006 | Pendiente |

## Requisitos

Node 20+, Docker Desktop y Git.

## Cómo correrlo

1. Levantar la infraestructura (Postgres, Redis, RabbitMQ):

       docker compose up -d

2. En cada servicio, copiar `.env.example` a `.env` y ajustar los secretos (`JWT_SECRET` debe ser igual en todos):

       cd services/identity
       cp .env.example .env
       npm install
       npm run start:dev

3. Pruebas de cada servicio:

       npm test
