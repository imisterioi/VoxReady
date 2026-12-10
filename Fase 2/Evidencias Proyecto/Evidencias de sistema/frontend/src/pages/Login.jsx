import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/i18n';
import { TEST_USERS, DEMO_PASSWORD, roleIndex, homeFor } from '../data/mockData';
import { apiFetch, saveSession } from '../lib/api';
import useTheme from '../hooks/useTheme';
import { setOrgPalette, setPaletteLocked } from '../lib/palette';
import Icon from '../components/Icon';
import LanguageSwitch from '../components/LanguageSwitch';
import { Avatar, Button, Field } from '../components/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState('');
  const [demoOpen, setDemoOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const demoRef = useRef(null);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { d, lang, languages, labels, setLanguage } = useI18n();

  // Sin sesión se usan los colores de VoxReady (no los de una organización)
  useEffect(() => {
    setOrgPalette(null);
    setPaletteLocked(false);
  }, []);

  // Cierra el selector de perfiles de demostración al hacer clic fuera o con Escape
  useEffect(() => {
    if (!demoOpen) return undefined;
    const onClick = (e) => { if (!demoRef.current?.contains(e.target)) setDemoOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setDemoOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [demoOpen]);

  // Inicia sesión contra el backend (POST /api/auth/login)
  const login = async (loginEmail, loginPassword) => {
    setError('');
    setLoading(loginEmail);
    try {
      const { token, user } = await apiFetch('/api/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: loginEmail, password: loginPassword },
      });
      saveSession(token, user);
      navigate(homeFor(user.role));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading('');
    }
  };

  const submitLogin = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError(d.login.errRequired);
    login(email.trim(), password);
  };

  return (
    <div className="relative h-dvh overflow-hidden bg-canvas text-ink font-sans">
      {/* Controles: idioma y tema */}
      <div className="absolute right-5 top-5 z-10 flex items-center gap-2">
        <LanguageSwitch value={lang} options={languages} labels={labels} onChange={(code) => setLanguage(code).catch(() => {})} />
        <button
          onClick={toggleTheme}
          title={d.theme}
          aria-label={d.theme}
          className="h-9 w-9 rounded-full border border-line bg-surface flex items-center justify-center text-muted hover:text-ink transition-colors"
        >
          <Icon name={isDark ? 'sun' : 'moon'} size={16} />
        </button>
      </div>

      <main className="grid h-dvh overflow-y-auto px-5 lg:grid-cols-2 lg:px-0">
        {/* Marca: solo el nombre, con un acento sobrio */}
        <div className="relative flex items-end justify-center pt-20 lg:items-center lg:pt-0">
          <div className="relative">
            <div aria-hidden="true" className="pointer-events-none absolute -left-10 -top-12 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />
            <h2 className="relative select-none font-sans text-[44px] font-bold leading-none tracking-[-0.045em] sm:text-[56px] lg:text-[clamp(60px,5.6vw,92px)]">
              Vox<span className="text-accent">Ready</span>
            </h2>
            <div aria-hidden="true" className="relative mt-5 flex items-center gap-1.5 lg:mt-7">
              <span className="h-1 w-12 rounded-full bg-accent" />
              <span className="h-1 w-3 rounded-full bg-accent/50" />
              <span className="h-1 w-1.5 rounded-full bg-accent/25" />
            </div>
          </div>
          <div aria-hidden="true" className="absolute right-0 top-1/2 hidden h-48 w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-line-strong to-transparent lg:block" />
        </div>

        <div className="flex items-start justify-center lg:items-center lg:pr-[6vw]">
        <div className="w-full max-w-[540px] py-10">

          {/* Tarjeta de inicio de sesión: borde degradado y luz de acento interior */}
          <div className="rounded-[28px] bg-gradient-to-br from-accent/60 via-line to-brand/40 p-px shadow-[0_30px_80px_-30px_rgb(15_27_42/0.35)]">
            <div className="relative overflow-hidden rounded-[27px] bg-surface px-8 pb-10 pt-11 sm:px-12 sm:pb-12 sm:pt-14">
              <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-accent/15 blur-3xl" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
              <div aria-hidden="true" className="absolute inset-x-10 top-0 h-[3px] rounded-b-full bg-gradient-to-r from-transparent via-accent to-transparent" />

              <div className="relative">
                <h1 className="text-[32px] font-semibold tracking-tight">{d.login.title}</h1>
                <p className="mt-2 text-[15px] text-muted leading-relaxed">{d.login.sub}</p>

                <form onSubmit={submitLogin} className="mt-9 space-y-6">
                  <Field label={d.login.emailL}>
                    <div className="group relative">
                      <Icon name="mail" size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
                      <input
                        className="input h-14 rounded-xl text-[15px] pl-11"
                        type="email"
                        placeholder={d.login.emailPh}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setError('');
                        }}
                        disabled={Boolean(loading)}
                        autoComplete="email"
                      />
                    </div>
                  </Field>
                  <Field label={d.login.passL}>
                    <div className="group relative">
                      <Icon name="lock" size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint transition-colors group-focus-within:text-accent" />
                      <input
                        className="input h-14 rounded-xl text-[15px] pl-11 pr-12"
                        type={showPass ? 'text' : 'password'}
                        placeholder={d.login.passPh}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                        disabled={Boolean(loading)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label={d.login.passL}
                        aria-pressed={showPass}
                        className={`absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg transition-colors hover:bg-subtle ${showPass ? 'text-accent' : 'text-faint hover:text-ink'}`}
                      >
                        <Icon name="eye" size={17} />
                      </button>
                    </div>
                  </Field>

                  {error && (
                    <p className="flex items-center gap-2 text-[13px] text-danger">
                      <Icon name="alert" size={14} />
                      {error}
                    </p>
                  )}

                  <Button type="submit" className="group h-14 w-full rounded-xl text-[16px]" size="lg" disabled={Boolean(loading)}>
                    {loading === email.trim() && loading ? 'Ingresando…' : d.login.signIn}
                    <Icon name="arrowRight" size={17} className="transition-transform group-hover:translate-x-1" />
                  </Button>
                </form>
              </div>
            </div>
          </div>
        </div>
        </div>
      </main>

      {/* Perfiles de demostración: selector flotante en la esquina inferior derecha */}
      <div ref={demoRef} className="absolute bottom-5 right-5 z-20 flex flex-col items-end">
        {demoOpen && (
          <div
            role="listbox"
            aria-label={d.login.testL}
            className="mb-2 w-[300px] rounded-2xl border border-line bg-surface/95 backdrop-blur p-1.5 shadow-lg"
          >
            <p className="px-3 pt-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-faint">{d.login.testL}</p>
            {TEST_USERS.map((u) => (
              <button
                key={u.email}
                role="option"
                aria-selected="false"
                onClick={() => {
                  setDemoOpen(false);
                  login(u.email, DEMO_PASSWORD);
                }}
                disabled={Boolean(loading)}
                className="group w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-left hover:bg-subtle transition-colors"
              >
                <Avatar initials={u.initials} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-ink">{u.name}</span>
                  <span className="block text-xs text-muted truncate">{d.roles[roleIndex(u.role)]}</span>
                </span>
                <Icon name="arrowRight" size={15} className="text-faint opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setDemoOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={demoOpen}
          disabled={Boolean(loading)}
          className="flex items-center gap-2 h-10 pl-4 pr-3.5 rounded-full border border-line bg-surface text-sm text-muted shadow-soft hover:text-ink hover:border-line-strong transition-all"
        >
          {loading && TEST_USERS.some((u) => u.email === loading) ? (
            <span className="h-4 w-4 rounded-full border-2 border-line border-t-ink animate-spin" />
          ) : null}
          {d.login.testL}
          <Icon name="chevronDown" size={15} className={`transition-transform ${demoOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </div>
  );
}
