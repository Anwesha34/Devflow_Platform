import { Bug, Eye, EyeOff, GitBranch, ShieldCheck } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('developer');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const uid = useId();

  const isRegister = mode === 'register';

  const getFieldErrors = () => {
    const errors = {};
    if (isRegister && name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }
    if (!EMAIL_RE.test(email.trim())) {
      errors.email = 'Enter a valid work or personal email address.';
    }
    if (isRegister ? password.length < 8 : password.length === 0) {
      errors.password = isRegister
        ? 'Password must be at least 8 characters.'
        : 'Password is required.';
    }
    return errors;
  };

  const errors = getFieldErrors();

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setTouched({});
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setTouched({ name: true, email: true, password: true });

    if (Object.keys(errors).length > 0) {
      if (errors.name) nameRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.password) passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password, role });
      } else {
        await login({ email: email.trim(), password });
      }
    } catch (err) {
      setServerError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 lg:grid lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-12 lg:flex">
        <div>
          <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-sm font-medium text-indigo-200">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            DevFlow Engineering Workspace
          </div>
          <h1 className="mt-8 text-4xl font-bold tracking-tight text-white">
            Track bugs, coordinate sprints, and ship with clear history.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-slate-300">
            Built for engineering teams who want structured bug lifecycle workflows,
            collaborative comment threads, and real-time project analytics without tool bloat.
          </p>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bug className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Bug Lifecycle Management
            </div>
            <p className="mt-1.5 text-sm text-slate-300">
              Report with severity &amp; reproduction steps &rarr; assign teammate &rarr;
              move to In Progress &rarr; resolve with full audit trail.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              Role-Aware Collaboration
            </div>
            <p className="mt-1.5 text-sm text-slate-300">
              JWT-authenticated workspaces, project member invites, and state-machine
              status validation backed by MongoDB.
            </p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center bg-slate-50 px-6 py-12 text-slate-900">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <GitBranch className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">DevFlow</span>
          </div>

          <div className="mt-4 flex rounded-xl bg-slate-100 p-1 lg:mt-0" role="tablist" aria-label="Authentication mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => handleModeSwitch('login')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
                !isRegister ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => handleModeSwitch('register')}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isRegister ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
            {isRegister ? 'Join your DevFlow workspace' : 'Welcome back'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isRegister
              ? 'Create an account to manage projects, report bugs, and collaborate.'
              : 'Sign in with your email and password to open your issue board.'}
          </p>

          {serverError ? (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              {serverError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {isRegister ? (
              <div>
                <label htmlFor={`${uid}-name`} className="block text-sm font-medium text-slate-700">
                  Full name <span className="text-rose-600" aria-hidden="true">*</span>
                </label>
                <input
                  ref={nameRef}
                  id={`${uid}-name`}
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  aria-invalid={touched.name && Boolean(errors.name)}
                  aria-describedby={touched.name && errors.name ? `${uid}-name-err` : undefined}
                  placeholder="Annasha Das"
                  className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600"
                />
                {touched.name && errors.name ? (
                  <p id={`${uid}-name-err`} className="mt-1 text-xs text-rose-600">
                    {errors.name}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label htmlFor={`${uid}-email`} className="block text-sm font-medium text-slate-700">
                Email address <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <input
                ref={emailRef}
                id={`${uid}-email`}
                name="email"
                type="email"
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                aria-invalid={touched.email && Boolean(errors.email)}
                aria-describedby={touched.email && errors.email ? `${uid}-email-err` : undefined}
                placeholder="annasha@devflow.dev"
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600"
              />
              {touched.email && errors.email ? (
                <p id={`${uid}-email-err`} className="mt-1 text-xs text-rose-600">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor={`${uid}-password`} className="block text-sm font-medium text-slate-700">
                Password <span className="text-rose-600" aria-hidden="true">*</span>
              </label>
              <div className="relative mt-1.5">
                <input
                  ref={passwordRef}
                  id={`${uid}-password`}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  required
                  minLength={isRegister ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  aria-invalid={touched.password && Boolean(errors.password)}
                  aria-describedby={
                    touched.password && errors.password
                      ? `${uid}-pw-err`
                      : isRegister
                        ? `${uid}-pw-hint`
                        : undefined
                  }
                  placeholder="••••••••"
                  className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-11 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              {isRegister ? (
                <p id={`${uid}-pw-hint`} className="mt-1 text-xs text-slate-500">
                  Minimum 8 characters.
                </p>
              ) : null}
              {touched.password && errors.password ? (
                <p id={`${uid}-pw-err`} className="mt-1 text-xs text-rose-600">
                  {errors.password}
                </p>
              ) : null}
            </div>

            {isRegister ? (
              <fieldset className="pt-1">
                <legend className="text-sm font-medium text-slate-700">Engineering role</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {[
                    { value: 'developer', label: 'Developer' },
                    { value: 'tech_lead', label: 'Tech Lead' },
                    { value: 'qa', label: 'QA' },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        role === option.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={role === option.value}
                        onChange={(e) => setRole(e.target.value)}
                        className="sr-only"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? isRegister
                  ? 'Creating workspace...'
                  : 'Signing in...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          {!isRegister ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <p className="font-medium text-slate-800">Testing locally?</p>
              <p className="mt-1">
                Create a fresh account or run <code className="rounded bg-slate-200 px-1 py-0.5">npm run seed</code> in{' '}
                <code className="rounded bg-slate-200 px-1 py-0.5">backend/</code> and sign in as{' '}
                <span className="font-mono text-slate-800">annasha@devflow.dev</span>.
              </p>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
