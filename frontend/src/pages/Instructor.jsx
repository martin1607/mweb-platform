import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { Button, Cover, Eyebrow, Field, Icon, LEVELS, money } from '../components/ui';
import { Icon2, Modal, Notice, Select, Stat, Tabs, TextArea } from '../components/extra';

function NewCourse({ onClose }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ title: '', description: '', price: '0', level: 'basico', category: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const body = {
        title: f.title.trim(),
        description: f.description.trim(),
        price: Number(f.price),
        level: f.level,
      };
      if (f.category.trim()) body.category = f.category.trim();
      const c = await api('/catalog/courses', { method: 'POST', body });
      navigate(`/instructor/cursos/${c.id}`);
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <Modal title="Nuevo curso" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título" value={f.title} onChange={set('title')} required minLength={3} placeholder="Ej. Diseño de APIs" />
        <TextArea
          label="Descripción"
          value={f.description}
          onChange={set('description')}
          required
          minLength={10}
          placeholder="Qué aprenderá el alumno (mínimo 10 caracteres)"
        />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Precio (0 = gratis)" type="number" min="0" step="0.01" value={f.price} onChange={set('price')} required />
          <Select label="Nivel" value={f.level} onChange={set('level')}>
            <option value="basico">Básico</option>
            <option value="intermedio">Intermedio</option>
            <option value="avanzado">Avanzado</option>
          </Select>
        </div>
        <Field label="Categoría (opcional)" value={f.category} onChange={set('category')} placeholder="backend, diseño…" />
        <Notice>{err}</Notice>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? 'Creando…' : 'Crear y editar contenido'}
        </Button>
      </form>
    </Modal>
  );
}

export default function Instructor() {
  const [tab, setTab] = useState('cursos');
  const [courses, setCourses] = useState(null);
  const [sales, setSales] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api('/catalog/my/courses')
      .then(setCourses)
      .catch((e) => setError(e.message));
    api('/payments/sales')
      .then(setSales)
      .catch((e) => setError(e.message));
  }, []);

  const maxRev = sales ? Math.max(...sales.byCourse.map((c) => c.revenue), 1) : 1;

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <Eyebrow>Panel del instructor</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(2.8rem,6vw,5rem)] leading-[.96] tracking-tight">
            Tu <em className="text-accent">estudio.</em>
          </h1>
        </div>
        <Button size="lg" onClick={() => setCreating(true)}>
          <Icon2 name="plus" className="size-4" /> Nuevo curso
        </Button>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <Stat label="Cursos" value={courses ? courses.length : '–'} note={courses ? `${courses.filter((c) => c.published).length} publicados` : ''} />
        <Stat label="Ventas" value={sales ? sales.totalSales : '–'} note="compras confirmadas" />
        <Stat label="Ingresos" value={sales ? `$${sales.totalRevenue.toFixed(2)}` : '–'} note="pagos simulados" />
      </div>

      <div className="mt-10">
        <Tabs
          tabs={[
            ['cursos', 'Mis cursos'],
            ['ventas', 'Ventas'],
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      <div className="mt-6">
        <Notice>{error}</Notice>
      </div>

      {tab === 'cursos' && (
        <div className="mt-4 space-y-3">
          {courses === null && !error && <div className="h-28 animate-pulse rounded-3xl bg-soft" />}

          {courses && courses.length === 0 && (
            <div className="rounded-3xl border border-dashed border-line p-14 text-center">
              <p className="font-display text-4xl">Aún no creas cursos</p>
              <p className="mt-2 text-muted">Empieza con el primero: módulos, lecciones, video y evaluaciones.</p>
              <Button className="mt-7" onClick={() => setCreating(true)}>
                Crear mi primer curso
              </Button>
            </div>
          )}

          {courses &&
            courses.map((c) => (
              <Link
                key={c.id}
                to={`/instructor/cursos/${c.id}`}
                className="group flex items-center gap-5 rounded-3xl border border-line bg-card p-3 transition hover:-translate-y-0.5 hover:border-muted"
              >
                <Cover title={c.title} seed={c.id} className="size-24 shrink-0 rounded-[18px]" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-widest ${
                        c.published ? 'bg-accent text-accent-ink' : 'bg-soft text-muted'
                      }`}
                    >
                      {c.published ? 'Publicado' : 'Borrador'}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-muted">
                      {LEVELS[c.level] || c.level}
                    </span>
                  </div>
                  <h2 className="mt-2 truncate font-display text-3xl leading-none">{c.title}</h2>
                </div>
                <span className="hidden text-lg font-medium sm:block">{money(c.price)}</span>
                <span className="mr-3 grid size-10 place-items-center rounded-full border border-line transition group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink">
                  <Icon name="arrow" className="size-4" />
                </span>
              </Link>
            ))}
        </div>
      )}

      {tab === 'ventas' && sales && (
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
          <section className="rounded-3xl border border-line bg-card p-7">
            <h2 className="font-display text-3xl">Por curso</h2>
            {sales.byCourse.length === 0 && <p className="mt-4 text-muted">Aún no hay ventas.</p>}
            <div className="mt-6 space-y-6">
              {sales.byCourse.map((c) => (
                <div key={c.courseId}>
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="truncate">{c.courseTitle}</p>
                    <p className="font-display text-2xl">${c.revenue.toFixed(2)}</p>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-soft">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(c.revenue / maxRev) * 100}%` }} />
                  </div>
                  <p className="mt-1.5 text-sm text-muted">{c.sales} {c.sales === 1 ? 'venta' : 'ventas'}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-card p-7">
            <h2 className="font-display text-3xl">Últimas compras</h2>
            {sales.recent.length === 0 && <p className="mt-4 text-muted">Cuando alguien compre, aparecerá aquí.</p>}
            <ul className="mt-5 divide-y divide-line">
              {sales.recent.map((p) => (
                <li key={p.paymentId} className="flex items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.userName}</p>
                    <p className="truncate text-sm text-muted">{p.courseTitle}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">${Number(p.amount).toFixed(2)}</p>
                    <p className="text-xs text-muted">
                      {p.paidAt ? new Date(p.paidAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {creating && <NewCourse onClose={() => setCreating(false)} />}
    </div>
  );
}