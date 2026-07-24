import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import GameLogo from '../components/GameLogo';
import { useAuth } from '../context/AuthContext';
import { loginUser } from '../services/authService';

const fieldMotion = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const getRequestedPath = (locationState) => {
  const from = locationState?.from;
  if (!from) return '';

  const path =
    typeof from === 'string'
      ? from
      : `${from.pathname || ''}${from.search || ''}${from.hash || ''}`;

  return path.startsWith('/') && !path.startsWith('//') ? path : '';
};

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleChange = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setError('');
    try {
      const { data } = await loginUser({
        email: form.email.trim(),
        password: form.password,
      });
      login(data.token, data.user);
      const requestedPath = getRequestedPath(location.state);
      const destination = data.user.starterChosen
        ? requestedPath || '/dashboard'
        : '/choose-starter';
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'The gateway could not verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="cinematic-backdrop relative min-h-screen overflow-hidden bg-[#050913]">
      <div className="noise" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_20%,rgba(35,230,255,.14),transparent_28rem),radial-gradient(circle_at_42%_78%,rgba(139,92,246,.12),transparent_30rem)]"
        aria-hidden="true"
      />
      <motion.div
        className="floating-orb left-[8%] top-[22%] h-2 w-2 bg-cyan shadow-[0_0_24px_8px_rgba(35,230,255,.28)]"
        animate={{ y: [0, -22, 0], opacity: [0.25, 0.75, 0.25] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
      <motion.div
        className="floating-orb bottom-[18%] left-[44%] h-3 w-3 bg-violet shadow-[0_0_28px_9px_rgba(139,92,246,.24)]"
        animate={{ y: [0, 18, 0], x: [0, 10, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[92rem] flex-col px-4 py-5 sm:px-7 lg:px-10">
        <header className="flex items-center justify-between">
          <GameLogo to={null} priority />
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-[#09111f]/55 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted sm:flex">
            <ShieldCheck size={12} aria-hidden="true" />
            Trainer sign-in gateway
          </div>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(25rem,30rem)] lg:py-8">
          <motion.section
            className="hidden max-w-2xl lg:block"
            initial={{ opacity: 0, x: -36 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">The rift is calling</p>
            <h1 className="mt-5 font-display text-[clamp(3.5rem,6vw,6.8rem)] font-bold leading-[0.88] tracking-[-0.065em] text-white">
              Return to
              <span className="text-gradient block">your legend.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-[#a8b8cf]">
              Your companions are waiting beyond the veil. Re-enter the realm, continue your
              expedition, and write the next chapter of your trainer story.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {[
                ['Living wilds', 'Explore'],
                ['Tactical duels', 'Battle'],
                ['Rare bonds', 'Collect'],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-[#09111f]/45 px-4 py-3 backdrop-blur-md"
                >
                  <p className="font-display text-sm font-bold text-white">{value}</p>
                  <p className="mt-0.5 font-ui text-[9px] font-bold uppercase tracking-[0.14em] text-text-muted">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.58, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="auth-form-column mx-auto max-w-md lg:max-w-none"
            aria-labelledby="login-title"
          >
            <div className="glass-panel relative overflow-hidden rounded-[1.75rem] p-5 shadow-[0_32px_100px_rgba(0,0,0,.48)] sm:p-8">
              <div
                className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-ocean/12 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative">
                <div className="mb-7 flex items-start gap-4">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-cyan/25 bg-cyan/10 text-cyan shadow-[0_0_28px_rgba(35,230,255,.1)]">
                    <ShieldCheck size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-ui text-[10px] font-bold uppercase tracking-[0.18em] text-cyan">
                      Trainer gateway
                    </p>
                    <h2
                      id="login-title"
                      className="mt-1 font-display text-2xl font-bold tracking-[-0.035em] text-white sm:text-3xl"
                    >
                      Welcome back
                    </h2>
                    <p className="mt-1 text-sm text-text-muted">
                      Synchronize with your adventure.
                    </p>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="alert"
                      className="mb-5 flex items-start gap-3 rounded-xl border border-ember/30 bg-ember/[0.08] px-4 py-3 text-sm text-ember-light"
                    >
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-ember shadow-[0_0_9px_#ff496c]" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.form
                  onSubmit={handleSubmit}
                  className="space-y-5"
                  initial="hidden"
                  animate="show"
                  transition={{ staggerChildren: 0.07 }}
                  noValidate
                >
                  <motion.div variants={fieldMotion}>
                    <label
                      htmlFor="login-email"
                      className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                    >
                      Email signal
                    </label>
                    <div className="relative">
                      <Mail
                        size={17}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                        aria-hidden="true"
                      />
                      <input
                        id="login-email"
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck="false"
                        className="game-input pl-11"
                        placeholder="trainer@poketra.com"
                        aria-invalid={Boolean(error)}
                        disabled={submitting}
                      />
                    </div>
                  </motion.div>

                  <motion.div variants={fieldMotion}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <label
                        htmlFor="login-password"
                        className="font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                      >
                        Access key
                      </label>
                      <span className="flex items-center gap-1 text-[10px] text-text-muted">
                        <KeyRound size={11} aria-hidden="true" />
                        Required
                      </span>
                    </div>
                    <div className="relative">
                      <KeyRound
                        size={17}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                        aria-hidden="true"
                      />
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        required
                        autoComplete="current-password"
                        className="game-input px-11"
                        placeholder="Enter your password"
                        aria-invalid={Boolean(error)}
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((shown) => !shown)}
                        className="absolute right-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:bg-white/5 hover:text-white"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                      </button>
                    </div>
                  </motion.div>

                  <motion.button
                    variants={fieldMotion}
                    type="submit"
                    disabled={submitting || !form.email || !form.password}
                    className="game-button mt-1 w-full"
                    whileTap={{ scale: submitting ? 1 : 0.985 }}
                  >
                    {submitting ? (
                      <>
                        <span
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                          aria-hidden="true"
                        />
                        Opening gateway
                      </>
                    ) : (
                      <>
                        Enter the realm
                        <ArrowRight size={17} aria-hidden="true" />
                      </>
                    )}
                  </motion.button>
                </motion.form>

                <div className="my-6 flex items-center gap-3" aria-hidden="true">
                  <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
                  <Sparkles size={13} className="text-violet/70" />
                  <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
                </div>

                <p className="text-center text-sm text-text-muted">
                  New to the Rift?{' '}
                  <Link
                    to="/register"
                    className="font-semibold text-cyan transition hover:text-white hover:underline hover:underline-offset-4"
                  >
                    Create your trainer
                  </Link>
                </p>
              </div>
            </div>

            <p className="mt-4 text-center font-ui text-[9px] font-semibold uppercase tracking-[0.16em] text-[#607088]">
              Credentials are verified when you sign in
            </p>
          </motion.section>
        </div>
      </div>
    </main>
  );
}
