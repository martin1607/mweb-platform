import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { Button, Eyebrow, Icon } from '../components/ui';

const fmt = (d) => new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Verify() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(code || '');
  const [state, setState] = useState({ status: 'idle' });

  useEffect(() => {
    if (!code) {
      setState({ status: 'idle' });
      return;
    }
    setInput(code);
    let off = false;
    setState({ status: 'loading' });
    api(`/certificates/verify/${encodeURIComponent(code.trim())}`, { auth: false })
      .then((d) => !off && setState({ status: 'ok', data: d }))
      .catch((e) => !off && setState({ status: e.status === 404 ? 'notfound' : 'error', message: e.message }));
    return () => {
      off = true;
    };
  }, [code]);

  const submit = (e) => {
    e.preventDefault();
    const c = input.trim().toUpperCase();
    if (c) navigate(`/verificar/${encodeURIComponent(c)}`);
  };

  return (
    <div className="mx-auto max-w-3xl px-5">
      <div className="text-center">
        <Eyebrow>Verificación pública</Eyebrow>
        <h1 className="mt-5 font-display text-[clamp(2.8rem,6.5vw,5rem)] leading-[.96] tracking-tight text-balance">
          Comprueba que un certificado es <em className="text-accent">auténtico.</em>
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-muted">
          Escribe el código que aparece en el PDF. No necesitas una cuenta.
        </p>
      </div>

      <form onSubmit={submit} className="mt-10 flex flex-col gap-3 sm:flex-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="CERT-XXXX-XXXX-XXXX"
          spellCheck={false}
          className="h-14 flex-1 rounded-full border border-line bg-card px-6 text-center font-mono text-base uppercase tracking-widest outline-none transition placeholder:text-muted/60 focus:border-ink"
        />
        <Button type="submit" size="lg" disabled={!input.trim()}>
          Verificar
        </Button>
      </form>

      <div className="mt-10">
        {state.status === 'loading' && <div className="h-64 animate-pulse rounded-[28px] bg-soft" />}

        {state.status === 'ok' && (
          <article className="rise relative overflow-hidden rounded-[32px] bg-ink p-10 text-paper">
            <span className="absolute -right-20 -top-20 size-72 rounded-full border border-paper/15" />
            <span className="absolute -right-8 -top-8 size-44 rounded-full bg-accent" />
            <div className="relative flex items-center gap-2 text-accent">
              <Icon name="shield" className="size-5" />
              <span className="font-mono text-[11px] uppercase tracking-[.18em]">Certificado válido</span>
            </div>
            <p className="relative mt-10 text-sm opacity-60">Se otorga a</p>
            <h2 className="relative mt-1 font-display text-6xl leading-none">{state.data.userName}</h2>
            <p className="relative mt-8 text-sm opacity-60">Por completar el curso</p>
            <p className="relative mt-1 font-display text-3xl leading-tight">{state.data.courseTitle}</p>
            <div className="relative mt-10 grid gap-6 border-t border-paper/15 pt-6 sm:grid-cols-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[.18em] opacity-60">Finalizado</p>
                <p className="mt-1">{fmt(state.data.completedAt)}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[.18em] opacity-60">Emitido</p>
                <p className="mt-1">{fmt(state.data.issuedAt)}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[.18em] opacity-60">Código</p>
                <p className="mt-1 font-mono text-sm tracking-wider text-accent">{state.data.code}</p>
              </div>
            </div>
          </article>
        )}

        {state.status === 'notfound' && (
          <div className="rise rounded-[28px] border border-line bg-card p-10 text-center">
            <p className="font-display text-4xl">No encontramos ese certificado</p>
            <p className="mt-3 text-muted">
              Revisa que el código esté completo y sin errores. Los códigos nunca usan 0, O, 1, I ni L.
            </p>
          </div>
        )}

        {state.status === 'error' && (
          <div className="rounded-[28px] border border-line bg-card p-10 text-center">
            <p className="font-display text-3xl">No se pudo verificar</p>
            <p className="mt-2 text-muted">{state.message}</p>
          </div>
        )}
      </div>
    </div>
  );
}