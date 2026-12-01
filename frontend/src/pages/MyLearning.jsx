import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { downloadCertificate } from '../lib/files';
import { Button, Cover, Eyebrow, Icon, Ring } from '../components/ui';
import { Icon2, Notice, Stat } from '../components/extra';

export default function MyLearning() {
  const [items, setItems] = useState(null);
  const [certs, setCerts] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const [e, c] = await Promise.all([
        api('/enrollments/mine'),
        api('/certificates/mine').catch(() => []),
      ]);
      setItems(e);
      setCerts(c);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const claim = async (courseId) => {
    setBusy(courseId);
    setError('');
    try {
      await api(`/certificates/claim/${courseId}`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const download = async (c) => {
    setBusy(c.id);
    setError('');
    try {
      await downloadCertificate(c.id, c.code);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const certByCourse = new Map(certs.map((c) => [c.courseId, c]));
  const completed = items ? items.filter((i) => i.completed).length : 0;
  const avg = items && items.length ? Math.round(items.reduce((a, i) => a + i.percent, 0) / items.length) : 0;

  return (
    <div className="mx-auto max-w-6xl px-5">
      <Eyebrow>Mi aprendizaje</Eyebrow>
      <h1 className="mt-4 font-display text-[clamp(2.8rem,6vw,5rem)] leading-[.96] tracking-tight">
        Tu <em className="text-accent">progreso</em>, de un vistazo.
      </h1>

      {items && items.length > 0 && (
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <Stat label="Cursos" value={items.length} note="en los que estás inscrito" />
          <Stat label="Completados" value={completed} note="listos para certificar" />
          <Stat label="Avance medio" value={`${avg}%`} note="entre todos tus cursos" />
        </div>
      )}

      <div className="mt-6">
        <Notice>{error}</Notice>
      </div>

      {items === null && !error && (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-56 animate-pulse rounded-3xl bg-soft" />
          ))}
        </div>
      )}

      {items && items.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-line p-14 text-center">
          <p className="font-display text-4xl">Aún no tienes cursos</p>
          <p className="mt-2 text-muted">Explora el catálogo y empieza con el primero.</p>
          <Button as={Link} to="/" className="mt-7">
            Ver catálogo
          </Button>
        </div>
      )}

      {items && items.length > 0 && (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {items.map((it) => {
            const cert = certByCourse.get(it.courseId);
            return (
              <article key={it.enrollmentId} className="rounded-3xl border border-line bg-card p-3">
                <div className="flex gap-4">
                  <Cover title={it.courseTitle} seed={it.courseId} className="size-32 shrink-0 rounded-[20px]" />
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 pr-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-[26px] leading-[1.05]">{it.courseTitle}</h2>
                      <p className="mt-2 text-sm text-muted">
                        {it.completedLessonIds.length} de {it.totalLessons} lecciones
                      </p>
                    </div>
                    <div className="relative shrink-0">
                      <Ring value={it.percent} size={76} stroke={8} />
                      <span className="absolute inset-0 grid place-items-center font-display text-xl">
                        {it.percent}%
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 p-2">
                  <Button as={Link} to={`/aula/${it.courseId}`} size="sm" variant={it.completed ? 'outline' : 'accent'}>
                    {it.completed ? 'Repasar' : it.percent > 0 ? 'Continuar' : 'Empezar'}
                    <Icon name="arrow" className="size-4" />
                  </Button>
                  {it.completed && !cert && (
                    <Button size="sm" onClick={() => claim(it.courseId)} disabled={busy === it.courseId}>
                      <Icon name="award" className="size-4" />
                      {busy === it.courseId ? 'Generando…' : 'Obtener certificado'}
                    </Button>
                  )}
                  {cert && (
                    <Button size="sm" onClick={() => download(cert)} disabled={busy === cert.id}>
                      <Icon2 name="download" className="size-4" />
                      Descargar certificado
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {certs.length > 0 && (
        <section className="mt-20">
          <Eyebrow>Certificados</Eyebrow>
          <h2 className="mt-4 font-display text-5xl leading-none tracking-tight">
            Tus <em>logros</em>
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {certs.map((c) => (
              <article key={c.id} className="relative overflow-hidden rounded-[28px] bg-ink p-8 text-paper">
                <span className="absolute -right-16 -top-16 size-56 rounded-full border border-paper/15" />
                <span className="absolute -right-6 -top-6 size-32 rounded-full bg-accent" />
                <Icon name="award" className="relative size-6 text-accent" />
                <p className="relative mt-10 font-mono text-[10px] uppercase tracking-[.18em] opacity-60">
                  Certificado de finalización
                </p>
                <h3 className="relative mt-2 font-display text-3xl leading-tight">{c.courseTitle}</h3>
                <p className="relative mt-5 font-mono text-[15px] tracking-wider text-accent">{c.code}</p>
                <p className="relative mt-1 text-sm opacity-60">
                  Emitido el {new Date(c.issuedAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                <div className="relative mt-6 flex flex-wrap gap-2">
                  <Button variant="accent" size="sm" onClick={() => download(c)} disabled={busy === c.id}>
                    <Icon2 name="download" className="size-4" /> Descargar PDF
                  </Button>
                  <Button
                    as={Link}
                    to={`/verificar/${c.code}`}
                    size="sm"
                    variant="outline"
                    className="!border-paper/30 !text-paper hover:!bg-paper/10"
                  >
                    Ver verificación
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}