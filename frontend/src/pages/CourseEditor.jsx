import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { uploadVideo } from '../lib/files';
import { Button, Eyebrow, Field, Icon, LEVELS } from '../components/ui';
import { Bar, Icon2, Modal, Notice, Select, Tabs, TextArea } from '../components/extra';

const TYPE_ICON = { video: 'play', text: 'book', quiz: 'award' };
const TYPE_LABEL = { video: 'Video', text: 'Lectura', quiz: 'Evaluación' };

/* ───────── Modal: nueva lección ───────── */
function LessonModal({ moduleId, onClose, onDone }) {
  const [f, setF] = useState({ title: '', type: 'video', content: '', minutes: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const body = { title: f.title.trim(), type: f.type };
      if (f.type === 'text') body.content = f.content;
      if (f.type === 'video' && f.minutes) body.durationSeconds = Math.round(Number(f.minutes) * 60);
      await api(`/catalog/modules/${moduleId}/lessons`, { method: 'POST', body });
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Nueva lección" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título" value={f.title} onChange={set('title')} required minLength={2} />
        <Select label="Tipo" value={f.type} onChange={set('type')}>
          <option value="video">Video</option>
          <option value="text">Lectura</option>
          <option value="quiz">Evaluación (quiz)</option>
        </Select>
        {f.type === 'text' && (
          <TextArea label="Contenido" value={f.content} onChange={set('content')} required rows={7} />
        )}
        {f.type === 'video' && (
          <Field label="Duración en minutos (opcional)" type="number" min="0" step="0.5" value={f.minutes} onChange={set('minutes')} />
        )}
        {f.type === 'quiz' && (
          <p className="text-sm text-muted">Después de crearla, usa «Crear evaluación» para armar las preguntas.</p>
        )}
        <Notice>{err}</Notice>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? 'Guardando…' : 'Agregar lección'}
        </Button>
      </form>
    </Modal>
  );
}

/* ───────── Modal: crear quiz ───────── */
const emptyQ = () => ({ text: '', options: ['', ''], correct: 0 });

function QuizModal({ courseId, lesson, onClose, onDone }) {
  const [title, setTitle] = useState(`Evaluación: ${lesson.title}`);
  const [passing, setPassing] = useState('70');
  const [maxAttempts, setMaxAttempts] = useState('');
  const [qs, setQs] = useState([emptyQ()]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const upd = (qi, fn) => setQs((arr) => arr.map((q, i) => (i === qi ? fn(q) : q)));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    for (const [i, q] of qs.entries()) {
      if (q.text.trim().length < 3) return setErr(`La pregunta ${i + 1} necesita un texto (mínimo 3 caracteres).`);
      if (q.options.some((o) => !o.trim())) return setErr(`La pregunta ${i + 1} tiene opciones vacías.`);
    }
    setBusy(true);
    try {
      const body = {
        courseId,
        lessonId: lesson.id,
        title: title.trim(),
        passingScore: Number(passing),
        questions: qs.map((q) => ({
          text: q.text.trim(),
          options: q.options.map((t) => ({ text: t.trim() })),
          correctIndex: q.correct,
        })),
      };
      if (maxAttempts) body.maxAttempts = Number(maxAttempts);
      const quiz = await api('/assessments/quizzes', { method: 'POST', body });
      await api(`/catalog/lessons/${lesson.id}`, { method: 'PATCH', body: { quizId: quiz.id } });
      onDone();
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Crear evaluación" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Título del quiz" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nota mínima (1-100)" type="number" min="1" max="100" value={passing} onChange={(e) => setPassing(e.target.value)} required />
          <Field label="Intentos máximos (opcional)" type="number" min="1" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} />
        </div>

        {qs.map((q, qi) => (
          <section key={qi} className="rounded-3xl border border-line p-5">
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs text-accent">PREGUNTA {qi + 1}</p>
              {qs.length > 1 && (
                <button
                  type="button"
                  onClick={() => setQs((a) => a.filter((_, i) => i !== qi))}
                  className="text-sm text-muted hover:text-accent"
                >
                  Quitar
                </button>
              )}
            </div>
            <Field
              className="mt-3"
              label="Enunciado"
              value={q.text}
              onChange={(e) => upd(qi, (x) => ({ ...x, text: e.target.value }))}
              placeholder="Escribe la pregunta"
            />
            <p className="mb-2 mt-4 text-sm font-medium">Opciones (marca la correcta)</p>
            <div className="space-y-2">
              {q.options.map((o, oi) => (
                <div key={oi} className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => upd(qi, (x) => ({ ...x, correct: oi }))}
                    aria-label="Marcar como correcta"
                    className={`grid size-6 shrink-0 place-items-center rounded-full border transition ${
                      q.correct === oi ? 'border-accent bg-accent text-accent-ink' : 'border-line'
                    }`}
                  >
                    {q.correct === oi && <Icon name="check" className="size-3" />}
                  </button>
                  <input
                    value={o}
                    onChange={(e) =>
                      upd(qi, (x) => ({ ...x, options: x.options.map((t, i) => (i === oi ? e.target.value : t)) }))
                    }
                    placeholder={`Opción ${String.fromCharCode(65 + oi)}`}
                    className="h-11 flex-1 rounded-2xl border border-line bg-card px-4 outline-none focus:border-ink"
                  />
                  {q.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        upd(qi, (x) => ({
                          ...x,
                          options: x.options.filter((_, i) => i !== oi),
                          correct: x.correct === oi ? 0 : x.correct > oi ? x.correct - 1 : x.correct,
                        }))
                      }
                      className="text-muted hover:text-accent"
                      aria-label="Quitar opción"
                    >
                      <Icon name="close" className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {q.options.length < 6 && (
              <button
                type="button"
                onClick={() => upd(qi, (x) => ({ ...x, options: [...x.options, ''] }))}
                className="mt-3 text-sm text-muted underline underline-offset-4 hover:text-ink"
              >
                Agregar opción
              </button>
            )}
          </section>
        ))}

        <Button type="button" variant="outline" onClick={() => setQs((a) => [...a, emptyQ()])}>
          <Icon2 name="plus" className="size-4" /> Agregar pregunta
        </Button>

        {lesson.quizId && (
          <p className="text-sm text-muted">Esta lección ya tenía un quiz. El nuevo lo reemplazará en el aula.</p>
        )}
        <Notice>{err}</Notice>
        <Button type="submit" size="lg" variant="accent" className="w-full" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar evaluación'}
        </Button>
      </form>
    </Modal>
  );
}

/* ───────── Pestaña: detalles ───────── */
function Details({ course, onSaved, onDeleted }) {
  const [f, setF] = useState({
    title: course.title,
    description: course.description,
    price: String(course.price),
    level: course.level,
    category: course.category || '',
  });
  const [msg, setMsg] = useState({ kind: '', text: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ kind: '', text: '' });
    try {
      const body = {
        title: f.title.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        level: f.level,
      };
      if (f.category.trim()) body.category = f.category.trim();
      await api(`/catalog/courses/${course.id}`, { method: 'PATCH', body });
      setMsg({ kind: 'ok', text: 'Cambios guardados.' });
      onSaved();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('¿Eliminar este curso con todos sus módulos y lecciones? No se puede deshacer.')) return;
    try {
      await api(`/catalog/courses/${course.id}`, { method: 'DELETE' });
      onDeleted();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
    }
  };

  return (
    <form onSubmit={save} className="max-w-2xl space-y-4">
      <Field label="Título" value={f.title} onChange={set('title')} required minLength={3} />
      <TextArea label="Descripción" value={f.description} onChange={set('description')} required minLength={10} rows={5} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Precio (0 = gratis)" type="number" min="0" step="0.01" value={f.price} onChange={set('price')} required />
        <Select label="Nivel" value={f.level} onChange={set('level')}>
          <option value="basico">Básico</option>
          <option value="intermedio">Intermedio</option>
          <option value="avanzado">Avanzado</option>
        </Select>
        <Field label="Categoría" value={f.category} onChange={set('category')} />
      </div>
      <Notice kind={msg.kind === 'ok' ? 'ok' : 'error'}>{msg.text}</Notice>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar cambios'}
        </Button>
        <Button type="button" variant="outline" onClick={remove}>
          <Icon2 name="trash" className="size-4" /> Eliminar curso
        </Button>
      </div>
    </form>
  );
}

/* ───────── Página ───────── */
export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [tab, setTab] = useState('contenido');
  const [students, setStudents] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modal, setModal] = useState(null);
  const [newModule, setNewModule] = useState('');
  const [uploading, setUploading] = useState('');

  const load = useCallback(
    () =>
      api(`/catalog/courses/${id}`)
        .then(setCourse)
        .catch((e) => setError(e.message)),
    [id],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (tab !== 'alumnos') return;
    api(`/enrollments/courses/${id}/students`)
      .then(setStudents)
      .catch((e) => setError(e.message));
  }, [tab, id]);

  const act = async (fn, okMsg = '') => {
    setError('');
    setNotice('');
    try {
      await fn();
      await load();
      if (okMsg) setNotice(okMsg);
    } catch (e) {
      setError(e.message);
    }
  };

  const addModule = (e) => {
    e.preventDefault();
    if (newModule.trim().length < 2) return;
    act(async () => {
      await api(`/catalog/courses/${id}/modules`, { method: 'POST', body: { title: newModule.trim() } });
      setNewModule('');
    });
  };

  const removeModule = (m) => {
    if (!window.confirm(`¿Eliminar el módulo «${m.title}» y sus lecciones?`)) return;
    act(() => api(`/catalog/modules/${m.id}`, { method: 'DELETE' }));
  };

  const removeLesson = (l) => {
    if (!window.confirm(`¿Eliminar la lección «${l.title}»?`)) return;
    act(() => api(`/catalog/lessons/${l.id}`, { method: 'DELETE' }));
  };

  const togglePublish = () =>
    act(
      () => api(`/catalog/courses/${id}`, { method: 'PATCH', body: { published: !course.published } }),
      course.published ? 'El curso volvió a borrador.' : 'Curso publicado. Ya aparece en el catálogo.',
    );

  const upload = async (lesson, file, input) => {
    if (!file) return;
    setUploading(lesson.id);
    await act(() => uploadVideo(lesson.id, file), 'Video subido correctamente.');
    setUploading('');
    if (input) input.value = '';
  };

  if (error && !course) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="font-display text-5xl">No se pudo abrir el curso</p>
        <p className="mt-3 text-muted">{error}</p>
        <Button as={Link} to="/instructor" className="mt-8">
          Volver al panel
        </Button>
      </div>
    );
  }
  if (!course) return <div className="mx-auto h-96 max-w-6xl animate-pulse rounded-3xl bg-soft" />;

  const lessonCount = course.modules.reduce((a, m) => a + m.lessons.length, 0);

  return (
    <div className="mx-auto max-w-6xl px-5">
      <Link to="/instructor" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-ink">
        <Icon2 name="back" className="size-4" /> Panel del instructor
      </Link>

      <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
                course.published ? 'bg-accent text-accent-ink' : 'bg-soft text-muted'
              }`}
            >
              {course.published ? 'Publicado' : 'Borrador'}
            </span>
            <Eyebrow>{LEVELS[course.level] || course.level}</Eyebrow>
          </div>
          <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,4rem)] leading-[.98] tracking-tight">{course.title}</h1>
          <p className="mt-2 text-muted">
            {course.modules.length} módulos · {lessonCount} lecciones
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button as={Link} to={`/aula/${id}`} variant="outline">
            <Icon2 name="eye" className="size-4" /> Vista previa
          </Button>
          <Button variant={course.published ? 'outline' : 'accent'} onClick={togglePublish}>
            {course.published ? 'Pasar a borrador' : 'Publicar curso'}
          </Button>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <Notice>{error}</Notice>
        <Notice kind="ok">{notice}</Notice>
      </div>

      <div className="mt-6">
        <Tabs
          tabs={[
            ['contenido', 'Contenido'],
            ['detalles', 'Detalles'],
            ['alumnos', 'Alumnos'],
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      <div className="mt-8">
        {tab === 'contenido' && (
          <div className="space-y-5">
            {course.modules.length === 0 && (
              <div className="rounded-3xl border border-dashed border-line p-12 text-center">
                <p className="font-display text-3xl">Empieza creando un módulo</p>
                <p className="mt-2 text-muted">Los módulos agrupan tus lecciones por tema.</p>
              </div>
            )}

            {course.modules.map((m, mi) => (
              <section key={m.id} className="rounded-3xl border border-line bg-card p-2">
                <header className="flex items-center gap-4 px-5 py-4">
                  <span className="font-mono text-sm text-accent">{String(mi + 1).padStart(2, '0')}</span>
                  <h2 className="flex-1 font-display text-2xl">{m.title}</h2>
                  <button
                    onClick={() => removeModule(m)}
                    className="grid size-9 place-items-center rounded-full text-muted transition hover:bg-soft hover:text-accent"
                    aria-label="Eliminar módulo"
                  >
                    <Icon2 name="trash" className="size-4" />
                  </button>
                </header>

                <ul>
                  {m.lessons.map((l) => {
                    const ready = l.type === 'video' ? !!l.videoKey : l.type === 'quiz' ? !!l.quizId : true;
                    return (
                      <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-2xl px-5 py-3 transition hover:bg-soft">
                        <span className="grid size-9 place-items-center rounded-full bg-soft text-muted">
                          <Icon name={TYPE_ICON[l.type]} className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate">{l.title}</p>
                          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
                            {TYPE_LABEL[l.type]}
                            {l.type === 'video' && ` · ${l.videoKey ? 'con video' : 'sin video'}`}
                            {l.type === 'quiz' && ` · ${l.quizId ? 'con evaluación' : 'sin evaluación'}`}
                          </p>
                        </div>
                        {!ready && <span className="size-2 rounded-full bg-accent" title="Falta contenido" />}

                        {l.type === 'video' && (
                          <label
                            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-sm transition hover:border-ink ${
                              uploading === l.id ? 'pointer-events-none opacity-50' : ''
                            }`}
                          >
                            <Icon2 name="upload" className="size-4" />
                            {uploading === l.id ? 'Subiendo…' : l.videoKey ? 'Reemplazar video' : 'Subir video'}
                            <input
                              type="file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => upload(l, e.target.files[0], e.target)}
                            />
                          </label>
                        )}
                        {l.type === 'quiz' && (
                          <Button size="sm" variant="outline" onClick={() => setModal({ type: 'quiz', lesson: l })}>
                            <Icon2 name="edit" className="size-4" /> {l.quizId ? 'Rehacer evaluación' : 'Crear evaluación'}
                          </Button>
                        )}
                        <button
                          onClick={() => removeLesson(l)}
                          className="grid size-9 place-items-center rounded-full text-muted transition hover:text-accent"
                          aria-label="Eliminar lección"
                        >
                          <Icon2 name="trash" className="size-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="px-3 pb-3 pt-1">
                  <Button size="sm" variant="ghost" onClick={() => setModal({ type: 'lesson', moduleId: m.id })}>
                    <Icon2 name="plus" className="size-4" /> Agregar lección
                  </Button>
                </div>
              </section>
            ))}

            <form onSubmit={addModule} className="flex flex-col gap-3 sm:flex-row">
              <input
                value={newModule}
                onChange={(e) => setNewModule(e.target.value)}
                placeholder="Título del nuevo módulo"
                className="h-12 flex-1 rounded-full border border-line bg-card px-5 outline-none transition placeholder:text-muted/70 focus:border-ink"
              />
              <Button type="submit" disabled={newModule.trim().length < 2}>
                <Icon2 name="plus" className="size-4" /> Agregar módulo
              </Button>
            </form>

            <p className="text-sm text-muted">
              Los alumnos ya inscritos conservan la lista de lecciones que tenía el curso al comprarlo; las nuevas solo cuentan para quienes se inscriban después.
            </p>
          </div>
        )}

        {tab === 'detalles' && (
          <Details
            key={course.updatedAt || course.title}
            course={course}
            onSaved={load}
            onDeleted={() => navigate('/instructor')}
          />
        )}

        {tab === 'alumnos' && (
          <div>
            {students === null && !error && <div className="h-40 animate-pulse rounded-3xl bg-soft" />}
            {students && students.length === 0 && (
              <div className="rounded-3xl border border-dashed border-line p-12 text-center">
                <Icon2 name="users" className="mx-auto size-8 text-muted" />
                <p className="mt-4 font-display text-3xl">Aún no hay alumnos</p>
                <p className="mt-2 text-muted">Cuando alguien compre el curso, verás aquí su avance.</p>
              </div>
            )}
            {students && students.length > 0 && (
              <div className="divide-y divide-line rounded-3xl border border-line bg-card">
                {students.map((s) => (
                  <div key={s.userId} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-6 py-5">
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate font-medium">{s.userName}</p>
                      <p className="truncate text-sm text-muted">{s.userEmail}</p>
                    </div>
                    <div className="w-48">
                      <div className="mb-1.5 flex justify-between text-sm">
                        <span className="text-muted">{s.completed ? 'Completado' : 'En progreso'}</span>
                        <span className="font-mono">{s.percent}%</span>
                      </div>
                      <Bar value={s.percent} />
                    </div>
                    <p className="w-28 text-right text-sm text-muted">
                      {new Date(s.enrolledAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {modal && modal.type === 'lesson' && (
        <LessonModal
          moduleId={modal.moduleId}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {modal && modal.type === 'quiz' && (
        <QuizModal
          courseId={id}
          lesson={modal.lesson}
          onClose={() => setModal(null)}
          onDone={() => {
            setModal(null);
            setNotice('Evaluación creada y vinculada a la lección.');
            load();
          }}
        />
      )}
    </div>
  );
}