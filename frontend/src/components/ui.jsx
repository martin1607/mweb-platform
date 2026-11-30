import { useEffect, useState } from 'react';

/* ───────── Iconos (SVG propios) ───────── */
const PATHS = {
  arrow: ['M5 12h14', 'M13 6l6 6-6 6'],
  check: ['M20 6 9 17l-5-5'],
  play: ['M7 4.5v15l12-7.5z'],
  book: ['M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z', 'M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5'],
  sun: [
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
  moon: ['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M21 21l-4.3-4.3'],
  award: ['M12 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', 'M8.5 13.5 7 22l5-3 5 3-1.5-8.5'],
  chart: ['M3 3v18h18', 'M7 15l4-4 3 3 5-6'],
  logout: ['M9 21H5V3h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  lock: ['M7 11h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7v5l3 2'],
  layers: ['M12 2 2 7l10 5 10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  shield: ['M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z', 'M9 12l2 2 4-4'],
};

export function Icon({ name, className = 'size-5', fill = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/* ───────── Marca ───────── */
export function Logo({ className = '' }) {
  return (
    <span className={`font-display text-[26px] leading-none tracking-tight ${className}`}>
      Cátedra<span className="text-accent">.</span>
    </span>
  );
}

/* ───────── Botón ───────── */
export function Button({ as: As = 'button', variant = 'primary', size = 'md', className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-200 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
  const sizes = {
    sm: 'h-9 px-4 text-sm',
    md: 'h-11 px-6 text-[15px]',
    lg: 'h-14 px-8 text-base',
  };
  const variants = {
    primary: 'bg-ink text-paper hover:bg-accent hover:text-accent-ink',
    accent: 'bg-accent text-accent-ink hover:brightness-110',
    outline: 'border border-line text-ink hover:border-ink bg-transparent',
    ghost: 'text-ink hover:bg-soft',
  };
  return <As className={`${base} ${sizes[size]} ${variants[variant]} ${className}`} {...props} />;
}

/* ───────── Etiqueta pequeña ───────── */
export function Eyebrow({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.18em] text-muted ${className}`}
    >
      <i className="size-1.5 rounded-full bg-accent" />
      {children}
    </span>
  );
}

/* ───────── Campo de formulario ───────── */
export function Field({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <input
        className="h-12 w-full rounded-2xl border border-line bg-card px-4 outline-none transition placeholder:text-muted/70 focus:border-ink"
        {...props}
      />
    </label>
  );
}

/* ───────── Portada generada ───────── */
const HUES = [18, 42, 95, 150, 190, 225, 275, 335];

function hash(str = '') {
  let h = 7;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

export function Cover({ title = '', seed, className = '' }) {
  const h = hash(seed || title);
  const hue = HUES[h % HUES.length];
  const variant = Math.floor(h / 8) % 3;
  return (
    <div className={`cover relative overflow-hidden ${className}`} style={{ '--h': hue }}>
      {variant === 0 && (
        <>
          <span className="shape absolute -right-10 -top-12 size-48 rounded-full" />
          <span className="shape2 absolute left-6 top-6 size-14 rotate-12 rounded-2xl" />
        </>
      )}
      {variant === 1 && (
        <>
          <span className="shape absolute -left-8 top-8 h-24 w-56 -rotate-12 rounded-full" />
          <span className="shape2 absolute right-6 top-6 size-16 rounded-full" />
        </>
      )}
      {variant === 2 && (
        <>
          <span className="shape absolute right-0 top-0 size-28 rounded-bl-[100%]" />
          <span className="shape2 absolute left-6 top-8 h-12 w-20 rounded-full" />
        </>
      )}
      <span className="cover-ink absolute -bottom-2 left-5 select-none font-display text-[7rem] leading-none">
        {title.charAt(0).toUpperCase()}
      </span>
    </div>
  );
}

/* ───────── Anillo de progreso ───────── */
export function Ring({ value = 0, size = 96, stroke = 9 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setV(value), 150);
    return () => clearTimeout(t);
  }, [value]);
  const r = 50 - stroke;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="-rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - v / 100)}
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)' }}
      />
    </svg>
  );
}

/* ───────── Utilidades ───────── */
export const money = (n) => (Number(n) === 0 ? 'Gratis' : `$${Number(n).toFixed(2)}`);

export const LEVELS = { basico: 'Básico', intermedio: 'Intermedio', avanzado: 'Avanzado' };

export const minutes = (sec) => {
  const m = Math.round((sec || 0) / 60);
  return m < 1 ? '' : `${m} min`;
};