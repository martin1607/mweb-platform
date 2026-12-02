import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer, StartedRedisContainer } from '@testcontainers/redis';

describe('Identidad (integración con Postgres y Redis reales)', () => {
  let app: INestApplication;
  let pg: StartedPostgreSqlContainer;
  let redis: StartedRedisContainer;
  let base = '';

  const call = async (
    path: string,
    opts: { method?: string; body?: unknown; token?: string } = {},
  ) => {
    const headers: Record<string, string> = {};
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    const res = await fetch(`${base}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* respuesta sin JSON */
    }
    return { status: res.status, json, text };
  };

  beforeAll(async () => {
    pg = await new PostgreSqlContainer('postgres:16-alpine').start();
    redis = await new RedisContainer('redis:7-alpine').start();

    // Estas variables se leen cuando se importa la app, por eso se importa después
    process.env.DB_URL = pg.getConnectionUri();
    process.env.REDIS_URL = redis.getConnectionUrl();
    process.env.JWT_SECRET = 'secreto-de-prueba-access';
    process.env.JWT_REFRESH_SECRET = 'secreto-de-prueba-refresh';

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('../src/app.module');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { setupMetrics } = require('../src/metrics');

    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.setGlobalPrefix('api/identity');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    setupMetrics(app);
    await app.listen(0, '127.0.0.1');
    base = `http://127.0.0.1:${(app.getHttpServer().address() as any).port}`;
  });

  afterAll(async () => {
    await app?.close();
    await redis?.stop();
    await pg?.stop();
  });

  const user = { name: 'Ana', email: 'ana@test.com', password: '12345678' };
  let access = '';
  let refresh = '';

  it('registra un usuario y devuelve tokens con rol alumno', async () => {
    const r = await call('/api/identity/auth/register', { method: 'POST', body: user });
    expect(r.status).toBe(201);
    expect(r.json.user.role).toBe('alumno');
    expect(r.json.accessToken).toBeDefined();
    access = r.json.accessToken;
    refresh = r.json.refreshToken;
  });

  it('rechaza el correo duplicado con 409', async () => {
    const r = await call('/api/identity/auth/register', { method: 'POST', body: user });
    expect(r.status).toBe(409);
  });

  it('nadie puede auto-asignarse el rol admin', async () => {
    const r = await call('/api/identity/auth/register', {
      method: 'POST',
      body: { name: 'Mala', email: 'mala@test.com', password: '12345678', role: 'admin' },
    });
    expect(r.status).toBe(400);
  });

  it('rechaza una contraseña corta con 400', async () => {
    const r = await call('/api/identity/auth/register', {
      method: 'POST',
      body: { name: 'Corta', email: 'corta@test.com', password: '123' },
    });
    expect(r.status).toBe(400);
  });

  it('login correcto da tokens y login incorrecto da 401', async () => {
    const ok = await call('/api/identity/auth/login', {
      method: 'POST',
      body: { email: user.email, password: user.password },
    });
    expect(ok.status).toBe(201);
    access = ok.json.accessToken;
    refresh = ok.json.refreshToken;

    const bad = await call('/api/identity/auth/login', {
      method: 'POST',
      body: { email: user.email, password: 'incorrecta' },
    });
    expect(bad.status).toBe(401);
  });

  it('/me exige token y devuelve los datos del usuario', async () => {
    expect((await call('/api/identity/auth/me')).status).toBe(401);
    const r = await call('/api/identity/auth/me', { token: access });
    expect(r.status).toBe(200);
    expect(r.json.email).toBe(user.email);
    expect(r.json.passwordHash).toBeUndefined();
  });

  it('un alumno recibe 403 en una ruta de admin', async () => {
    const r = await call('/api/identity/auth/admin-only', { token: access });
    expect(r.status).toBe(403);
  });

  it('refresh renueva la sesión y el logout la invalida (Redis real)', async () => {
    const renewed = await call('/api/identity/auth/refresh', {
      method: 'POST',
      body: { refreshToken: refresh },
    });
    expect(renewed.status).toBe(201);

    const out = await call('/api/identity/auth/logout', {
      method: 'POST',
      token: renewed.json.accessToken,
    });
    expect(out.status).toBe(201);

    const after = await call('/api/identity/auth/refresh', {
      method: 'POST',
      body: { refreshToken: renewed.json.refreshToken },
    });
    expect(after.status).toBe(401);
  });

  it('expone métricas Prometheus con las rutas ya visitadas', async () => {
    const r = await call('/metrics');
    expect(r.status).toBe(200);
    expect(r.text).toContain('http_request_duration_seconds_count');
    expect(r.text).toContain('route="/api/identity/auth/login"');
  });
});