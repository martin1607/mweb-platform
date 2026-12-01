import { useEffect } from 'react';
import { Icon } from './ui';

const P = {
  plus: ['M12 5v14', 'M5 12h14'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'],
  download: ['M12 4v12', 'M7 11l5 5 5-5', 'M4 20h16'],
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  users: [
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    'M22 21v-2a4 4 0 0 0-3-3.87',
    'M16 3.13a4 4 0 0 1 0 7.75',
  ],
  coin: [
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    'M14.5 9.5c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.5.7-2.5 1.8 0 2.5 5 1.2 5 3.7 0 1.1-1.1 1.8-2.5 1.8-1.1 0-2-.4-2.5-1.2',
    'M12 6.5v1.8',
    'M12 15.7v1.8',
  ],
  edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  eye: ['M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  back: ['M19 12H5', 'M11 18l-6-6 6-6'],
  video: ['M3 6h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H3z', 'M17 10l4-2v8l-4-2'],
};

export function Icon2({ name, className = 'size-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {P[name].map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-ink/40 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="grid min-h-full place-items-center">
        <div
          className={`rise my-6 w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-[28px] border border-line bg-card p-7`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-6 flex items-start justify-between gap-4">
            <h3 className="font-display text-3xl leading-tight">{title}</h3>
            <button
              onClick={onClose}
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-soft hover:text-ink"
              aria-label="Cerrar"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full rounded-2xl border border-line bg-card px-4 outline-none transition placeholder:text-muted/70 focus:border-ink';

export function TextArea({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <textarea rows={4} className={`${inputCls} resize-y py-3`} {...props} />
    </label>
  );
}

export function Select({ label, className = '', children, ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <select className={`${inputCls} h-12`} {...props}>
        {children}
      </select>
    </label>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="inline-flex gap-1 rounded-full border border-line bg-card p-1">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className={`h-10 rounded-full px-5 text-sm font-medium transition ${
            value === key ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, note }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-6">
      <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">{label}</p>
      <p className="mt-3 font-display text-5xl leading-none">{value}</p>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
    </div>
  );
}

export function Bar({ value = 0 }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-soft">
      <div
        className="h-full rounded-full bg-accent transition-all duration-700"
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
}

export function Notice({ kind = 'error', children }) {
  if (!children) return null;
  const cls = kind === 'error' ? 'bg-accent/10 text-accent' : 'bg-soft text-ink';
  return <p className={`rounded-2xl p-3 text-sm ${cls}`}>{children}</p>;
}