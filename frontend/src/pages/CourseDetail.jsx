import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { Button, Cover, Eyebrow, Icon, LEVELS, minutes, money } from '../components/ui';

const TYPES = {
  video: { icon: 'play', label: 'Video' },
  text: { icon: 'book', label: 'Lectura' },
  quiz: { icon: 'award', label: 'Evaluación' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function Checkout({ course, onClose, onDone }) {
  const [step, setStep] = useState('confirm');
  const [err, setErr] = useState('');
  const free = Number(course.price) === 0;

  const pay = async () => {
    setStep('processing');
    setErr('');
    try {
      if (free) {
        await api('/enrollments', { method: 'POST', body: { courseId: course.id } });
      } else {
        const p = await api('/payments', { method: 'POST', body: { courseId: course.id } });
        await api(`/payments/${p.paymentId}/confirm`, { method: 'POST' });
      }
      // La inscripción llega por evento (RabbitMQ): esperamos a que aparezca
      for (let i = 0; i < 10; i++) {
        const list = await api('/enrollments/mine');
        if (list.some((e) => e.courseId === course.id)) break;
        await sleep(700);
      }
      setStep('done');
      onDone();
    } catch (e) {
      setErr(e.message);
      setStep('error');
    }
  };

  const busy = step === 'processing';

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
    >
      <div
        className="rise w-full max-w-md rounded-[28px] border border-line bg-card p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {step === 'done' ? (
          <div className="text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-accent text-accent-ink">
              <Icon name="check" className="size-7" />
            </span>
            <h3 className="mt-6 font-display text-4xl leading-none">Listo, ya estás dentro</h3>
            <p className="mt-3 text-muted">Tu inscripción a «{course.title}» está activa.</p>
            <Button as={Link} to="/mis-cursos" size="lg" className="mt-8 w-full">
              Ir a mi aprendizaje
            </Button>
          </div>
        ) : (
          <>
            <Eyebrow>{free ? 'Inscripción' : 'Resumen de compra'}</Eyebrow>
            <h3 className="mt-4 font-display text-3xl leading-tight">{course.title}</h3>

            <div className="mt-6 flex items-center justify-between border-y border-line py-4">
              <span className="text-muted">Total</span>
              <span className="font-display text-4xl">{money(course.price)}</span>
            </div>

            {!free && (
              <p className="mt-4 flex gap-2.5 text-sm text-muted">
                <Icon name="shield" className="mt-0.5 size-4 shrink-0" />
                Pago simulado: no se realiza ningún cargo real ni se piden datos de tarjeta.
              </p>
            )}

            {step === 'error' && (
              <p className="mt-4 rounded-2xl bg-accent/10 p-3 text-sm text-accent">{err}</p>
            )}

            <div className="mt-7 flex gap-3">
              <Button variant="outline" onClick={onClose} disabled={busy} className="flex-1">
                Cancelar
              </Button>
              <Button variant="accent" onClick={pay} disabled={busy} className="flex-[1.4]">
                {busy ? 'Procesando…' : free ? 'Inscribirme' : 'Confirmar pago'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CourseDetail() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();

  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');
  const [enrolled, setEnrolled] = useState(false);
  const [checkout, setCheckout] = useState(false);

  useEffect(() => {
    setCourse(null);
    setError('');
    api(`/catalog/courses/${id}`)
      .then(setCourse)
      .catch((e) => setError(e.status === 404 ? 'Este curso no existe o aún no está publicado.' : e.message));
  }, [id, user?.id]);

  useEffect(() => {
    if (!user) {
      setEnrolled(false);
      return;
    }
    api('/enrollments/mine')
      .then((l) => setEnrolled(l.some((e) => e.courseId === id)))
      .catch(() => {});
  }, [id, user?.id]);

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="font-display text-5xl">Curso no disponible</p>
        <p className="mt-3 text-muted">{error}</p>
        <Button as={Link} to="/" className="mt-8">
          Volver al catálogo
        </Button>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse px-5">
        <div className="h-72 rounded-3xl bg-soft" />
        <div className="mt-8 h-10 w-2/3 rounded bg-soft" />
      </div>
    );
  }

  const isOwner = user && (user.id === course.instructorId || user.role === 'admin');
  const lessons = course.modules.flatMap((m) => m.lessons);
  const totalSec = lessons.reduce((a, l) => a + (l.durationSeconds || 0), 0);

  const buy = () => {
    if (!user) {
      navigate(`/entrar?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setCheckout(true);
  };

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <Cover title={course.title} seed={course.id} className="h-64 rounded-[28px] md:h-80" />

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Eyebrow>{course.category || 'Curso'}</Eyebrow>
            <span className="rounded-full border border-line px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted">
              {LEVELS[course.level] || course.level}
            </span>
            {!course.published && (
              <span className="rounded-full bg-accent/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-accent">
                Borrador
              </span>
            )}
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.6rem,5.5vw,4.5rem)] leading-[.98] tracking-tight text-balance">
            {course.title}
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{course.description}</p>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted">
            <span className="flex items-center gap-2">
              <Icon name="layers" className="size-4" /> {course.modules.length} módulos
            </span>
            <span className="flex items-center gap-2">
              <Icon name="book" className="size-4" /> {lessons.length} lecciones
            </span>
            {totalSec > 0 && (
              <span className="flex items-center gap-2">
                <Icon name="clock" className="size-4" /> {minutes(totalSec)} de video
              </span>
            )}
          </div>

          <h2 className="mt-14 font-display text-4xl">Programa</h2>
          <div className="mt-6 space-y-4">
            {course.modules.length === 0 && (
              <p className="text-muted">El instructor aún no agrega módulos.</p>
            )}
            {course.modules.map((m, mi) => (
              <section key={m.id} className="rounded-3xl border border-line bg-card p-2">
                <header className="flex items-center gap-4 px-5 py-4">
                  <span className="font-mono text-sm text-accent">{String(mi + 1).padStart(2, '0')}</span>
                  <h3 className="font-display text-2xl">{m.title}</h3>
                </header>
                <ul>
                  {m.lessons.map((l) => {
                    const t = TYPES[l.type] || TYPES.text;
                    return (
                      <li
                        key={l.id}
                        className="flex items-center gap-4 rounded-2xl px-5 py-3.5 transition hover:bg-soft"
                      >
                        <span className="grid size-9 place-items-center rounded-full bg-soft text-muted">
                          <Icon name={t.icon} className="size-4" fill={l.type === 'play'} />
                        </span>
                        <span className="flex-1">{l.title}</span>
                        <span className="hidden font-mono text-[11px] uppercase tracking-widest text-muted sm:block">
                          {t.label}
                          {l.durationSeconds > 0 && ` · ${minutes(l.durationSeconds)}`}
                        </span>
                        {!enrolled && !isOwner && <Icon name="lock" className="size-4 text-muted" />}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>

        {/* Tarjeta de compra */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-[28px] border border-line bg-card p-8">
            <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">Precio</p>
            <p className="mt-2 font-display text-6xl leading-none">{money(course.price)}</p>

            <div className="mt-8">
              {isOwner ? (
                <p className="rounded-2xl bg-soft p-4 text-sm text-muted">
                  Eres el instructor de este curso. Gestiónalo desde el panel de instructor.
                </p>
              ) : enrolled ? (
                <Button as={Link} to="/mis-cursos" size="lg" variant="accent" className="w-full">
                  Continuar curso <Icon name="arrow" className="size-4" />
                </Button>
              ) : (
                <Button size="lg" variant="accent" className="w-full" onClick={buy}>
                  {Number(course.price) === 0 ? 'Inscribirme gratis' : 'Comprar curso'}
                </Button>
              )}
            </div>

            <ul className="mt-8 space-y-3.5 border-t border-line pt-6 text-sm">
              {[
                'Acceso a todas las lecciones',
                'Seguimiento de tu progreso',
                'Certificado con código verificable',
              ].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <Icon name="check" className="size-4 text-accent" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {checkout && (
        <Checkout
          course={course}
          onClose={() => setCheckout(false)}
          onDone={() => setEnrolled(true)}
        />
      )}
    </div>
  );
}