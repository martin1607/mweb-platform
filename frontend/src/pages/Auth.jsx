import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { Button, Eyebrow, Field, Logo } from '../components/ui';

export default function Auth({ mode }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/';
  const user = useAuth((s) => s.user);
  const setSession = useAuth((s) => s.setSession);

  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'alumno' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, next, navigate]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isLogin
        ? await api('/identity/auth/login', {
            method: 'POST',
            auth: false,
            body: { email: form.email, password: form.password },
          })
        : await api('/identity/auth/register', {
            method: 'POST',
            auth: false,
            body: form,
          });
      setSession(data);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const other = isLogin ? `/registro${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}` : `/entrar${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-5 lg:grid-cols-2">
      {/* Panel decorativo */}
      <div className="relative hidden min-h-[600px] overflow-hidden rounded-[32px] bg-ink p-10 text-paper lg:flex lg:flex-col lg:justify-between">
        <span className="absolute -right-24 -top-24 size-96 rounded-full border border-paper/15" />
        <span className="absolute -right-10 -top-10 size-72 rounded-full border border-paper/15" />
        <span className="absolute right-6 top-6 size-48 rounded-full bg-accent" />
        <Logo className="relative" />
        <div className="relative">
          <p className="font-display text-6xl leading-[.98] tracking-tight">
            Cada lección <em className="text-accent">cuenta.</em>
          </p>
          <p className="mt-5 max-w-sm opacity-70">
            Aprende a tu ritmo, mide tu avance y llévate un certificado que cualquiera puede verificar.
          </p>
        </div>
      </div>

      {/* Formulario */}
      <div className="flex items-center">
        <form onSubmit={submit} className="rise mx-auto w-full max-w-md py-8">
          <Eyebrow>{isLogin ? 'Bienvenido de nuevo' : 'Crear cuenta'}</Eyebrow>
          <h1 className="mt-4 font-display text-5xl leading-none tracking-tight">
            {isLogin ? 'Entrar' : 'Empieza hoy'}
          </h1>

          <div className="mt-9 space-y-5">
            {!isLogin && (
              <Field
                label="Nombre"
                value={form.name}
                onChange={set('name')}
                placeholder="Tu nombre completo"
                required
                minLength={2}
                autoComplete="name"
              />
            )}
            <Field
              label="Correo"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="tu@correo.com"
              required
              autoComplete="email"
            />
            <Field
              label="Contraseña"
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder={isLogin ? 'Tu contraseña' : 'Mínimo 8 caracteres'}
              required
              minLength={isLogin ? undefined : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />

            {!isLogin && (
              <div>
                <span className="mb-2 block text-sm font-medium">Quiero</span>
                <div className="grid grid-cols-2 gap-2 rounded-full border border-line bg-card p-1">
                  {[
                    ['alumno', 'Aprender'],
                    ['instructor', 'Enseñar'],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: value }))}
                      className={`h-10 rounded-full text-sm font-medium transition ${
                        form.role === value ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {error && <p className="mt-5 rounded-2xl bg-accent/10 p-3 text-sm text-accent">{error}</p>}

          <Button type="submit" size="lg" className="mt-8 w-full" disabled={loading}>
            {loading ? 'Un momento…' : isLogin ? 'Entrar' : 'Crear cuenta'}
          </Button>

          <p className="mt-6 text-center text-sm text-muted">
            {isLogin ? '¿Aún no tienes cuenta? ' : '¿Ya tienes cuenta? '}
            <Link to={other} className="font-medium text-ink underline underline-offset-4 hover:text-accent">
              {isLogin ? 'Regístrate' : 'Entra'}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}