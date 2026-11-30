import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../store/auth';
import { useTheme } from '../store/theme';
import { Button, Icon, Logo } from './ui';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Navbar() {
  const user = useAuth((s) => s.user);
  const clear = useAuth((s) => s.clear);
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setMenu(false);
    setOpen(false);
  }, [location.pathname]);

  const staff = user && (user.role === 'instructor' || user.role === 'admin');

  const links = [
    { to: '/', label: 'Cursos', end: true },
    ...(user ? [{ to: '/mis-cursos', label: 'Mi aprendizaje' }] : []),
    ...(staff ? [{ to: '/instructor', label: 'Panel instructor' }] : []),
    { to: '/verificar', label: 'Verificar certificado' },
  ];

  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm transition ${
      isActive ? 'bg-soft text-ink' : 'text-muted hover:text-ink'
    }`;

  const logout = async () => {
    await api('/identity/auth/logout', { method: 'POST' }).catch(() => {});
    clear();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="fixed inset-x-0 top-4 z-40 px-4">
      <div className="relative mx-auto max-w-5xl">
        <div className="flex h-14 items-center justify-between rounded-full border border-line bg-card/75 pl-6 pr-2 backdrop-blur-xl">
          <Link to="/" aria-label="Inicio">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={toggle}
              className="grid size-10 place-items-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
              aria-label="Cambiar tema"
            >
              <Icon name={theme === 'light' ? 'moon' : 'sun'} className="size-[18px]" />
            </button>

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setOpen((o) => !o)}
                  className="flex size-10 items-center justify-center rounded-full bg-ink font-medium text-paper transition hover:bg-accent hover:text-accent-ink"
                  aria-label="Cuenta"
                >
                  {user.name.charAt(0).toUpperCase()}
                </button>
                {open && (
                  <div className="absolute right-0 top-13 w-64 rounded-3xl border border-line bg-card p-2 shadow-xl">
                    <div className="px-4 py-3">
                      <p className="truncate font-medium">{user.name}</p>
                      <p className="truncate text-sm text-muted">{user.email}</p>
                      <p className="mt-2 inline-block rounded-full bg-soft px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-muted">
                        {user.role}
                      </p>
                    </div>
                    <button
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition hover:bg-soft"
                    >
                      <Icon name="logout" className="size-4" />
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Button as={Link} to="/entrar" size="sm" className="hidden sm:inline-flex">
                Entrar
              </Button>
            )}

            <button
              onClick={() => setMenu((m) => !m)}
              className="grid size-10 place-items-center rounded-full text-ink transition hover:bg-soft md:hidden"
              aria-label="Menú"
            >
              <Icon name={menu ? 'close' : 'menu'} />
            </button>
          </div>
        </div>

        {menu && (
          <div className="absolute inset-x-0 top-16 rounded-3xl border border-line bg-card p-3 shadow-xl md:hidden">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkClass + ''}>
                {({ isActive }) => (
                  <span className={`block rounded-2xl px-4 py-3 ${isActive ? 'bg-soft' : ''}`}>{l.label}</span>
                )}
              </NavLink>
            ))}
            {!user && (
              <Link to="/entrar" className="mt-1 block rounded-2xl bg-ink px-4 py-3 text-center text-paper">
                Entrar
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-28 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div>
            <Logo className="!text-[64px] md:!text-[96px]" />
            <p className="mt-4 max-w-sm text-muted">
              Cursos en video con seguimiento de avance y certificados que cualquiera puede verificar.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-sm text-muted">
            <Link to="/" className="transition hover:text-ink">Cursos</Link>
            <Link to="/verificar" className="transition hover:text-ink">Verificar un certificado</Link>
            <Link to="/registro" className="transition hover:text-ink">Crear cuenta</Link>
          </div>
        </div>
        <p className="mt-12 font-mono text-[11px] uppercase tracking-[.18em] text-muted">
          Proyecto académico de microservicios
        </p>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main className="pt-28">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}