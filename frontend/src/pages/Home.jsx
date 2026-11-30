import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { Button, Cover, Eyebrow, Icon, LEVELS, Ring, money } from '../components/ui';

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-10 pt-6 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <Eyebrow className="rise">Plataforma de cursos</Eyebrow>
        <h1
          className="rise mt-6 font-display text-[clamp(3.2rem,7.2vw,6rem)] leading-[.94] tracking-tight text-balance"
          style={{ animationDelay: '.08s' }}
        >
          Aprende a tu ritmo y <em className="text-accent">demuéstralo</em> con un certificado verificable.
        </h1>
        <p className="rise mt-7 max-w-lg text-lg text-muted" style={{ animationDelay: '.16s' }}>
          Cursos en video, evaluaciones con calificación automática y seguimiento de tu avance lección por lección.
        </p>
        <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '.24s' }}>
          <Button as="a" href="#catalogo" size="lg">
            Explorar cursos <Icon name="arrow" className="size-4" />
          </Button>
          <Button as={Link} to="/verificar" size="lg" variant="outline">
            Verificar certificado
          </Button>
        </div>
      </div>

      {/* Composición visual */}
      <div className="relative mx-auto h-[440px] w-full max-w-[460px]" aria-hidden="true">
        <div className="float absolute left-0 top-0 w-60 rounded-3xl border border-line bg-card p-5">
          <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">Tu avance</p>
          <div className="mt-3 flex items-center gap-4">
            <div className="relative">
              <Ring value={72} size={84} />
              <span className="absolute inset-0 grid place-items-center font-display text-2xl">72%</span>
            </div>
            <p className="text-sm leading-snug text-muted">
              Lección <span className="text-ink">8 de 11</span>
            </p>
          </div>
        </div>

        <div
          className="float absolute right-0 top-28 w-[17.5rem] rounded-3xl bg-ink p-6 text-paper"
          style={{ '--r': '3deg', animationDelay: '-2s' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[.18em] opacity-60">Certificado</span>
            <Icon name="award" className="size-5 text-accent" />
          </div>
          <p className="mt-6 font-display text-3xl leading-none">María Gómez</p>
          <p className="mt-2 text-sm opacity-60">Curso completado</p>
          <div className="mt-6 flex items-center justify-between border-t border-paper/15 pt-4">
            <span className="font-mono text-[13px] tracking-wider">CERT-7K3M-9QX2-H4TD</span>
          </div>
        </div>

        <div
          className="float absolute bottom-0 left-10 w-64 rounded-3xl border border-line bg-card p-5"
          style={{ animationDelay: '-4s' }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">Al comprar</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            {['Pago confirmado', 'Inscripción creada', 'Progreso iniciado'].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid size-5 place-items-center rounded-full bg-accent text-accent-ink">
                  <Icon name="check" className="size-3" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Bento() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <div className="mb-10 max-w-xl">
        <Eyebrow>Cómo funciona</Eyebrow>
        <h2 className="mt-4 font-display text-5xl leading-none tracking-tight">
          Todo el recorrido, <em>en un solo lugar.</em>
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-6">
        <article className="rounded-3xl border border-line bg-card p-8 md:col-span-4">
          <Icon name="chart" className="size-6 text-accent" />
          <h3 className="mt-5 font-display text-3xl">Progreso real, lección por lección</h3>
          <p className="mt-3 max-w-md text-muted">
            Marca lecciones como completadas y mira tu porcentaje de avance crecer en tiempo real.
          </p>
          <div className="mt-8 flex gap-1.5">
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} className={`h-10 flex-1 rounded-full ${i < 9 ? 'bg-accent' : 'bg-soft'}`} />
            ))}
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-3xl bg-accent p-8 text-accent-ink md:col-span-2">
          <Icon name="shield" className="size-6" />
          <div>
            <h3 className="mt-8 font-display text-3xl leading-tight">Certificados verificables</h3>
            <p className="mt-3 text-sm opacity-80">
              Cada uno incluye un código único que cualquiera puede comprobar en línea.
            </p>
          </div>
        </article>

        <article className="rounded-3xl border border-line bg-card p-8 md:col-span-2">
          <Icon name="book" className="size-6 text-accent" />
          <h3 className="mt-5 font-display text-2xl">Evaluaciones</h3>
          <p className="mt-2 text-sm text-muted">Quizzes con calificación automática y nota mínima para aprobar.</p>
        </article>

        <article className="rounded-3xl border border-line bg-card p-8 md:col-span-2">
          <Icon name="lock" className="size-6 text-accent" />
          <h3 className="mt-5 font-display text-2xl">Compra simulada</h3>
          <p className="mt-2 text-sm text-muted">Pagas y quedas inscrito al instante, sin pasos manuales.</p>
        </article>

        <article className="rounded-3xl border border-line bg-soft p-8 md:col-span-2">
          <Icon name="layers" className="size-6 text-accent" />
          <h3 className="mt-5 font-display text-2xl">Para instructores</h3>
          <p className="mt-2 text-sm text-muted">Panel con alumnos, avance y ventas de cada curso.</p>
        </article>
      </div>
    </section>
  );
}

function CourseCard({ c, i }) {
  return (
    <Link
      to={`/cursos/${c.id}`}
      className="rise group block rounded-3xl border border-line bg-card p-2 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(0,0,0,.4)]"
      style={{ animationDelay: `${Math.min(i, 8) * 0.05}s` }}
    >
      <div className="relative">
        <Cover title={c.title} seed={c.id} className="aspect-[4/3] rounded-[20px]" />
        <span className="absolute left-3 top-3 rounded-full bg-card/85 px-3 py-1 font-mono text-[10px] uppercase tracking-widest backdrop-blur">
          {LEVELS[c.level] || c.level}
        </span>
      </div>
      <div className="p-4 pt-5">
        {c.category && (
          <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">{c.category}</p>
        )}
        <h3 className="mt-1.5 font-display text-[28px] leading-[1.05]">{c.title}</h3>
        <div className="mt-5 flex items-center justify-between">
          <span className="text-lg font-medium">{money(c.price)}</span>
          <span className="grid size-10 place-items-center rounded-full border border-line transition duration-300 group-hover:-rotate-45 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink">
            <Icon name="arrow" className="size-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Skeletons() {
  return Array.from({ length: 3 }).map((_, i) => (
    <div key={i} className="animate-pulse rounded-3xl border border-line bg-card p-2">
      <div className="aspect-[4/3] rounded-[20px] bg-soft" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-1/3 rounded bg-soft" />
        <div className="h-7 w-4/5 rounded bg-soft" />
        <div className="h-5 w-1/4 rounded bg-soft" />
      </div>
    </div>
  ));
}

export default function Home() {
  const [courses, setCourses] = useState(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let off = false;
    const t = setTimeout(() => {
      api(`/catalog/courses${q ? `?q=${encodeURIComponent(q)}` : ''}`, { auth: false })
        .then((d) => {
          if (off) return;
          setError('');
          setCourses(d);
        })
        .catch((e) => !off && setError(e.message));
    }, 250);
    return () => {
      off = true;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <>
      <Hero />
      <Bento />

      <section id="catalogo" className="mx-auto max-w-6xl scroll-mt-28 px-5">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Eyebrow>Catálogo</Eyebrow>
            <h2 className="mt-4 font-display text-5xl leading-none tracking-tight">
              Cursos <em>disponibles</em>
            </h2>
          </div>
          <label className="relative block w-full md:w-80">
            <Icon name="search" className="absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por título o categoría"
              className="h-12 w-full rounded-full border border-line bg-card pl-11 pr-4 outline-none transition placeholder:text-muted/70 focus:border-ink"
            />
          </label>
        </div>

        {error && (
          <div className="rounded-3xl border border-line bg-card p-8 text-center">
            <p className="font-display text-2xl">No pudimos cargar el catálogo</p>
            <p className="mt-2 text-muted">{error}</p>
          </div>
        )}

        {!error && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses === null && <Skeletons />}
            {courses && courses.map((c, i) => <CourseCard key={c.id} c={c} i={i} />)}
          </div>
        )}

        {courses && courses.length === 0 && !error && (
          <div className="rounded-3xl border border-dashed border-line p-12 text-center">
            <p className="font-display text-3xl">Nada por aquí todavía</p>
            <p className="mt-2 text-muted">
              {q ? 'Prueba con otra búsqueda.' : 'Aún no hay cursos publicados.'}
            </p>
          </div>
        )}
      </section>
    </>
  );
}