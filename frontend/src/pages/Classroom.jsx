import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { downloadCertificate, videoUrl } from '../lib/files';
import { useAuth } from '../store/auth';
import { Button, Eyebrow, Icon, Ring } from '../components/ui';
import { Icon2, Notice } from '../components/extra';

const ICONS = { video: 'play', text: 'book', quiz: 'award' };

function Placeholder({ icon, title, text }) {
  return (
    <div className="grid aspect-video w-full place-items-center rounded-[28px] border border-dashed border-line bg-card p-8 text-center">
      <div>
        <Icon name={icon} className="mx-auto size-8 text-muted" />
        <p className="mt-4 font-display text-3xl">{title}</p>
        <p className="mt-2 text-muted">{text}</p>
      </div>
    </div>
  );
}

function Quiz({ quizId, onPassed }) {
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadHistory = () =>
    api(`/assessments/quizzes/${quizId}/attempts/mine`)
      .then(setHistory)
      .catch(() => {});

  useEffect(() => {
    api(`/assessments/quizzes/${quizId}`)
      .then(setQuiz)
      .catch((e) => setError(e.message));
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  if (error && !quiz) return <Notice>{error}</Notice>;
  if (!quiz) return <div className="h-64 animate-pulse rounded-[28px] bg-soft" />;

  const answered = Object.keys(answers).length;
  const complete = answered === quiz.questions.length;
  const best = history.reduce((m, a) => Math.max(m, a.score), 0);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const body = {
        answers: Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId })),
      };
      const r = await api(`/assessments/quizzes/${quizId}/attempts`, { method: 'POST', body });
      setResult(r);
      loadHistory();
      if (r.passed) onPassed();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const retry = () => {
    setAnswers({});
    setResult(null);
    setError('');
  };

  if (result) {
    return (
      <div className="rounded-[28px] border border-line bg-card p-10 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">Resultado</p>
        <p className={`mt-4 font-display text-8xl leading-none ${result.passed ? 'text-accent' : ''}`}>
          {result.score}%
        </p>
        <p className="mt-4 font-display text-3xl">{result.passed ? 'Aprobado' : 'No alcanzaste la nota'}</p>
        <p className="mt-2 text-muted">
          {result.correct} de {result.total} correctas. Nota mínima: {result.passingScore}%.
          {result.attemptsLeft !== null && ` Intentos restantes: ${result.attemptsLeft}.`}
        </p>
        {!result.passed && result.attemptsLeft !== 0 && (
          <Button onClick={retry} className="mt-8">
            Intentar de nuevo
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>
          Nota mínima {quiz.passingScore}%
          {quiz.maxAttempts ? ` · máximo ${quiz.maxAttempts} intentos` : ''}
          {history.length > 0 && ` · mejor nota ${best}%`}
        </span>
        <span className="font-mono text-[11px] uppercase tracking-widest">
          {answered}/{quiz.questions.length} respondidas
        </span>
      </div>

      {quiz.questions.map((q, qi) => (
        <section key={q.id} className="rounded-3xl border border-line bg-card p-6">
          <p className="font-mono text-xs text-accent">{String(qi + 1).padStart(2, '0')}</p>
          <h3 className="mt-2 font-display text-2xl leading-snug">{q.text}</h3>
          <div className="mt-5 space-y-2">
            {q.options.map((o, oi) => {
              const on = answers[q.id] === o.id;
              return (
                <button
                  key={o.id}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                  className={`flex w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition ${
                    on ? 'border-ink bg-soft' : 'border-line hover:border-muted'
                  }`}
                >
                  <span
                    className={`grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs ${
                      on ? 'bg-accent text-accent-ink' : 'bg-soft text-muted'
                    }`}
                  >
                    {String.fromCharCode(65 + oi)}
                  </span>
                  {o.text}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <Notice>{error}</Notice>
      <Button size="lg" variant="accent" onClick={submit} disabled={!complete || busy} className="w-full">
        {busy ? 'Calificando…' : complete ? 'Enviar respuestas' : 'Responde todas las preguntas'}
      </Button>
    </div>
  );
}

export default function Classroom() {
  const { courseId } = useParams();
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [progress, setProgress] = useState(null);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [lessonErr, setLessonErr] = useState('');
  const [actionErr, setActionErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [cert, setCert] = useState(null);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const c = await api(`/catalog/courses/${courseId}`);
        let p = null;
        let pv = false;
        try {
          p = await api(`/enrollments/courses/${courseId}/progress`);
        } catch (e) {
          if (e.status === 404) pv = true;
          else throw e;
        }
        if (pv && !(user.id === c.instructorId || user.role === 'admin')) {
          navigate(`/cursos/${courseId}`, { replace: true });
          return;
        }
        if (off) return;
        setCourse(c);
        setProgress(p);
        setPreview(pv);
        const flat = c.modules.flatMap((m) => m.lessons);
        const done = p ? p.completedLessonIds : [];
        setActiveId((flat.find((l) => !done.includes(l.id)) || flat[0])?.id ?? null);
      } catch (e) {
        if (!off) setError(e.message);
      }
    })();
    return () => {
      off = true;
    };
  }, [courseId, user.id, user.role, navigate]);

  useEffect(() => {
    if (!activeId) return;
    let off = false;
    setLesson(null);
    setLessonErr('');
    setActionErr('');
    api(`/catalog/lessons/${activeId}`)
      .then((l) => !off && setLesson(l))
      .catch((e) => !off && setLessonErr(e.message));
    return () => {
      off = true;
    };
  }, [activeId]);

  useEffect(() => {
    if (!progress || !progress.completed) return;
    api('/certificates/mine')
      .then((l) => setCert(l.find((c) => c.courseId === courseId) || null))
      .catch(() => {});
  }, [progress?.completed, courseId]); // eslint-disable-line react-hooks/exhaustive-deps

  const flat = useMemo(
    () => (course ? course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleTitle: m.title }))) : []),
    [course],
  );

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="font-display text-5xl">No pudimos abrir el aula</p>
        <p className="mt-3 text-muted">{error}</p>
        <Button as={Link} to="/mis-cursos" className="mt-8">
          Volver a mis cursos
        </Button>
      </div>
    );
  }
  if (!course) {
    return <div className="mx-auto h-96 max-w-7xl animate-pulse rounded-3xl bg-soft" />;
  }

  const completedIds = progress ? progress.completedLessonIds : [];
  const idx = flat.findIndex((l) => l.id === activeId);
  const active = flat[idx];
  const next = flat[idx + 1];
  const done = completedIds.includes(activeId);

  const complete = async () => {
    if (preview || !activeId) return;
    setActionErr('');
    setBusy(true);
    try {
      const p = await api(`/enrollments/courses/${courseId}/lessons/${activeId}/complete`, { method: 'POST' });
      setProgress(p);
    } catch (e) {
      setActionErr(
        e.message === 'La lección no pertenece a este curso'
          ? 'Esta lección se añadió después de tu inscripción y no cuenta para tu avance.'
          : e.message,
      );
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    setBusy(true);
    setActionErr('');
    try {
      const c = await api(`/certificates/claim/${courseId}`, { method: 'POST' });
      setCert(c);
    } catch (e) {
      setActionErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setBusy(true);
    try {
      await downloadCertificate(cert.id, cert.code);
    } catch (e) {
      setActionErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-5">
      <Link to={preview ? `/instructor/cursos/${courseId}` : '/mis-cursos'} className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
        <Icon2 name="back" className="size-4" /> {preview ? 'Volver al editor' : 'Mis cursos'}
      </Link>

      {preview && (
        <p className="mt-4 rounded-2xl bg-soft p-4 text-sm text-muted">
          Vista previa como instructor: el progreso no se guarda.
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <Eyebrow>{active ? active.moduleTitle : course.title}</Eyebrow>
          <h1 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1] tracking-tight">
            {active ? active.title : 'Este curso aún no tiene lecciones'}
          </h1>

          <div className="mt-7">
            {lessonErr && <Notice>{lessonErr}</Notice>}
            {!lessonErr && active && !lesson && <div className="aspect-video animate-pulse rounded-[28px] bg-soft" />}

            {lesson && lesson.type === 'video' &&
              (lesson.videoKey ? (
                <video
                  key={lesson.id}
                  controls
                  src={videoUrl(lesson.videoKey)}
                  onEnded={() => !done && complete()}
                  className="aspect-video w-full rounded-[28px] bg-ink"
                />
              ) : (
                <Placeholder icon="play" title="Video no disponible" text="El instructor aún no sube el video de esta lección." />
              ))}

            {lesson && lesson.type === 'text' && (
              <article className="whitespace-pre-wrap rounded-[28px] border border-line bg-card p-8 text-lg leading-relaxed">
                {lesson.content}
              </article>
            )}

            {lesson && lesson.type === 'quiz' &&
              (lesson.quizId ? (
                <Quiz key={lesson.quizId} quizId={lesson.quizId} onPassed={() => !done && complete()} />
              ) : (
                <Placeholder icon="award" title="Evaluación pendiente" text="El instructor aún no vincula un quiz a esta lección." />
              ))}
          </div>

          {active && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!preview &&
                (done ? (
                  <span className="inline-flex h-11 items-center gap-2 rounded-full bg-soft px-5 text-sm">
                    <Icon name="check" className="size-4 text-accent" /> Lección completada
                  </span>
                ) : (
                  lesson && lesson.type !== 'quiz' && (
                    <Button variant="accent" onClick={complete} disabled={busy}>
                      <Icon name="check" className="size-4" /> Marcar como completada
                    </Button>
                  )
                ))}
              {next && (
                <Button variant="outline" onClick={() => setActiveId(next.id)}>
                  Siguiente lección <Icon name="arrow" className="size-4" />
                </Button>
              )}
            </div>
          )}

          <div className="mt-4">
            <Notice>{actionErr}</Notice>
          </div>

          {progress && progress.completed && (
            <div className="relative mt-8 overflow-hidden rounded-[28px] bg-ink p-8 text-paper">
              <span className="absolute -right-10 -top-10 size-40 rounded-full bg-accent" />
              <Icon name="award" className="relative size-6 text-accent" />
              <h2 className="relative mt-4 font-display text-4xl leading-tight">Completaste el curso</h2>
              <p className="relative mt-2 max-w-md opacity-70">
                Tu certificado incluye un código único que cualquiera puede verificar.
              </p>
              <div className="relative mt-6 flex flex-wrap items-center gap-3">
                {cert ? (
                  <>
                    <Button variant="accent" onClick={download} disabled={busy}>
                      <Icon2 name="download" className="size-4" /> Descargar certificado
                    </Button>
                    <span className="font-mono text-sm tracking-wider text-accent">{cert.code}</span>
                  </>
                ) : (
                  <Button variant="accent" onClick={claim} disabled={busy}>
                    {busy ? 'Generando…' : 'Obtener certificado'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          {progress && (
            <div className="mb-4 flex items-center gap-5 rounded-3xl border border-line bg-card p-5">
              <div className="relative">
                <Ring value={progress.percent} size={80} stroke={8} />
                <span className="absolute inset-0 grid place-items-center font-display text-xl">{progress.percent}%</span>
              </div>
              <div>
                <p className="font-display text-2xl leading-tight">{course.title}</p>
                <p className="mt-1 text-sm text-muted">
                  {completedIds.length} de {progress.totalLessons} lecciones
                </p>
              </div>
            </div>
          )}

          <div className="max-h-[60vh] space-y-3 overflow-y-auto rounded-3xl border border-line bg-card p-2">
            {course.modules.map((m, mi) => (
              <section key={m.id}>
                <p className="px-4 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[.18em] text-muted">
                  {String(mi + 1).padStart(2, '0')} · {m.title}
                </p>
                {m.lessons.map((l) => {
                  const isDone = completedIds.includes(l.id);
                  const isActive = l.id === activeId;
                  return (
                    <button
                      key={l.id}
                      onClick={() => setActiveId(l.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ${
                        isActive ? 'bg-soft' : 'hover:bg-soft/60'
                      }`}
                    >
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-full ${
                          isDone ? 'bg-accent text-accent-ink' : 'bg-soft text-muted'
                        }`}
                      >
                        <Icon name={isDone ? 'check' : ICONS[l.type] || 'book'} className="size-3.5" />
                      </span>
                      <span className={isActive ? 'font-medium' : ''}>{l.title}</span>
                    </button>
                  );
                })}
              </section>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}