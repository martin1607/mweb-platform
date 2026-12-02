# Cátedra: Plataforma de Cursos con Progreso y Certificados

Proyecto de microservicios para vender cursos en video, controlar el avance de cada alumno,
gestionar pagos simulados y emitir certificados PDF con código verificable.

## Arquitectura

| Servicio | Puerto | Función |
|---|---|---|
| identity | 3001 | Registro, login, roles, refresh tokens (Redis) |
| catalog | 3002 | Cursos, módulos, lecciones y videos |
| enrollments | 3003 | Inscripciones, progreso y % de avance |
| assessments | 3004 | Quizzes y calificación automática |
| payments | 3005 | Pagos simulados y ventas |
| certificates | 3006 | PDF con código verificable y verificación pública |

Cada servicio tiene su propia base de datos PostgreSQL. Se comunican por RabbitMQ con los eventos
`inscripcion.creada`, `pago.confirmado`, `curso.completado`, `quiz.aprobado` y `certificado.emitido`.

Infraestructura: Traefik (gateway), Prometheus, Grafana, Loki y Promtail.
Frontend: React, Vite, Tailwind, React Router y Zustand.

## Requisitos

Node 20+, Docker Desktop y Git.

## Cómo correrlo

1. En cada servicio, copiar `.env.example` a `.env` y usar el mismo `JWT_SECRET` en todos.
2. Instalar dependencias (`npm install`) en cada servicio y en `frontend`.
3. Desde la raíz, en PowerShell: `.\restart-all.ps1`

## Accesos

- Aplicación: http://localhost:5173
- API Gateway: http://localhost:8000/api (panel de Traefik en :8088)
- Grafana: http://localhost:3000 (admin/admin)
- Prometheus: http://localhost:9090
- RabbitMQ: http://localhost:15672 (guest/guest)

## Pruebas

- Unitarias: `npm test` dentro de cada servicio.
- Integración (Testcontainers, requiere Docker): ver `services/identity/test`.

## Decisiones de diseño

- Los archivos (videos y PDF) se guardan en disco detrás de una interfaz `StorageService`,
  lista para cambiar a S3/MinIO.
- La inscripción guarda una copia de las lecciones del curso al momento de comprar.
- El pago es simulado; confirmar de nuevo un pago reenvía el evento (reintento seguro).

## Mejoras pendientes

- Restringir contenido y videos a alumnos inscritos.
- Exigir aprobar el quiz para completar su lección.
- Patrón outbox para no perder eventos si RabbitMQ cae.
- Almacenamiento S3 con URLs firmadas y despliegue en Kubernetes.