import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import GameLogo from '../components/GameLogo';
import { useAuth } from '../context/AuthContext';
import useUI from '../hooks/useUI';
import { registerUser, updateAvatar } from '../services/authService';

const STEPS = [
  { label: 'Identity', icon: Fingerprint },
  { label: 'Access', icon: ShieldCheck },
  { label: 'Avatar', icon: Sparkles },
];

const AVATARS = [
  { id: 'trainer1', glyph: '🧑', name: 'Pathfinder', aura: 'from-cyan/30 to-ocean/5' },
  { id: 'trainer2', glyph: '👩', name: 'Vanguard', aura: 'from-violet/30 to-fuchsia-500/5' },
  { id: 'trainer3', glyph: '🧒', name: 'Wayfarer', aura: 'from-leaf/30 to-emerald-500/5' },
  { id: 'trainer4', glyph: '👨', name: 'Ranger', aura: 'from-gold/30 to-orange-500/5' },
  { id: 'trainer5', glyph: '👧', name: 'Seeker', aura: 'from-ember/30 to-rose-500/5' },
  { id: 'trainer6', glyph: '🧙', name: 'Arcanist', aura: 'from-violet/35 to-ocean/10' },
];

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const slideVariants = {
  enter: (direction) => ({ opacity: 0, x: direction > 0 ? 28 : -28 }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({ opacity: 0, x: direction > 0 ? -28 : 28 }),
};

const getPasswordStrength = (password) => {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;
  return score;
};

export default function Register() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [avatar, setAvatar] = useState('trainer1');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [avatarWarning, setAvatarWarning] = useState('');
  const [accountCreated, setAccountCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const { notify, sound } = useUI();
  const navigate = useNavigate();

  const passwordStrength = useMemo(
    () => getPasswordStrength(form.password),
    [form.password],
  );
  const selectedAvatar = AVATARS.find((option) => option.id === avatar) || AVATARS[0];

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  };

  const validateStep = (targetStep) => {
    const nextErrors = {};

    if (targetStep === 0) {
      const username = form.username.trim();
      if (username.length < 3) nextErrors.username = 'Use at least 3 characters.';
      if (username.length > 20) nextErrors.username = 'Keep your callsign under 20 characters.';
    }

    if (targetStep === 1) {
      if (!EMAIL_PATTERN.test(form.email.trim())) {
        nextErrors.email = 'Enter a valid email address.';
      }
      if (form.password.length < 6) {
        nextErrors.password = 'Your access key needs at least 6 characters.';
      }
      if (form.confirmPassword !== form.password) {
        nextErrors.confirmPassword = 'The access keys do not match.';
      }
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const goToStep = (nextStep) => {
    setDirection(nextStep > step ? 1 : -1);
    setStep(nextStep);
    setError('');
    sound('click');
  };

  const handleAdvance = () => {
    if (!validateStep(step)) {
      sound('error');
      return;
    }
    goToStep(Math.min(step + 1, STEPS.length - 1));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (accountCreated) {
      navigate('/choose-starter');
      return;
    }

    if (step < STEPS.length - 1) {
      handleAdvance();
      return;
    }

    if (submitting) return;
    setSubmitting(true);
    setError('');
    setAvatarWarning('');

    try {
      const { data } = await registerUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      login(data.token, data.user);

      try {
        await updateAvatar(avatar);
        login(data.token, { ...data.user, avatar });
        notify({
          type: 'success',
          title: 'Trainer awakened',
          message: `Welcome to the Rift, ${data.user.username}.`,
        });
        navigate('/choose-starter');
      } catch {
        const warning =
          'Your account is ready, but this avatar could not be synchronized. The default avatar is active and can be changed later.';
        setAccountCreated(true);
        setAvatarWarning(warning);
        notify({
          type: 'warning',
          title: 'Avatar sync delayed',
          message: 'Your account was created safely. You can continue with the default avatar.',
        });
      }
    } catch (err) {
      const message =
        err.response?.data?.message || 'We could not create your trainer. Please try again.';
      setError(message);
      notify({
        type: 'error',
        title: 'Registration interrupted',
        message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="cinematic-backdrop relative min-h-screen overflow-hidden bg-[#050913]">
      <div className="noise" />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_14%,rgba(139,92,246,.16),transparent_26rem),radial-gradient(circle_at_22%_74%,rgba(35,230,255,.1),transparent_30rem)]"
        aria-hidden="true"
      />
      <motion.div
        className="floating-orb left-[6%] top-[32%] h-2.5 w-2.5 bg-cyan shadow-[0_0_26px_9px_rgba(35,230,255,.24)]"
        animate={{ y: [0, -26, 0], opacity: [0.3, 0.85, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
      <motion.div
        className="floating-orb bottom-[12%] left-[47%] h-3 w-3 bg-violet shadow-[0_0_30px_10px_rgba(139,92,246,.22)]"
        animate={{ y: [0, 22, 0], x: [0, -10, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-[94rem] flex-col px-4 py-5 sm:px-7 lg:px-10">
        <header className="flex items-center justify-between">
          <GameLogo to="/login" priority />
          <Link
            to="/login"
            className="rounded-xl border border-white/10 bg-[#09111f]/55 px-3 py-2 font-ui text-[10px] font-bold uppercase tracking-[0.13em] text-text-muted backdrop-blur-md transition hover:border-cyan/30 hover:text-white sm:px-4"
          >
            Sign in
          </Link>
        </header>

        <div className="grid flex-1 items-center gap-9 py-8 lg:grid-cols-[minmax(18rem,.75fr)_minmax(32rem,1fr)] xl:grid-cols-[minmax(23rem,.9fr)_minmax(35rem,1fr)]">
          <motion.section
            className="hidden max-w-xl lg:block"
            initial={{ opacity: 0, x: -34 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="eyebrow">Trainer initiation</p>
            <h1 className="mt-5 font-display text-[clamp(3.2rem,5.6vw,6.4rem)] font-bold leading-[0.9] tracking-[-0.06em] text-white">
              Forge your
              <span className="text-gradient block">own path.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-[#a8b8cf]">
              Choose your identity, secure your trainer signal, and step through the Rift. Your
              first companion is waiting on the other side.
            </p>

            <div className="mt-8 space-y-3">
              {[
                ['01', 'Create your trainer identity'],
                ['02', 'Secure your adventure'],
                ['03', 'Choose your look'],
              ].map(([number, text], index) => (
                <div
                  key={number}
                  className={`flex items-center gap-4 rounded-2xl border px-4 py-3 transition ${
                    index === step
                      ? 'border-cyan/30 bg-cyan/[0.08] text-white'
                      : index < step
                        ? 'border-leaf/20 bg-leaf/[0.045] text-[#bfebdd]'
                        : 'border-white/8 bg-[#09111f]/35 text-text-muted'
                  }`}
                >
                  <span
                    className={`grid h-8 w-8 place-items-center rounded-lg font-display text-[10px] font-bold ${
                      index < step ? 'bg-leaf/15 text-leaf' : 'bg-white/5 text-cyan'
                    }`}
                  >
                    {index < step ? <Check size={14} /> : number}
                  </span>
                  <span className="text-sm">{text}</span>
                </div>
              ))}
            </div>
          </motion.section>

          <motion.section
            className="auth-form-column mx-auto max-w-2xl lg:max-w-none"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.58, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            aria-labelledby="register-title"
          >
            <div className="glass-panel relative overflow-hidden rounded-[1.75rem] shadow-[0_32px_100px_rgba(0,0,0,.48)]">
              <div
                className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full bg-violet/12 blur-3xl"
                aria-hidden="true"
              />

              <div className="relative border-b border-white/8 px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="font-ui text-[10px] font-bold uppercase tracking-[0.18em] text-cyan">
                      Step {step + 1} of {STEPS.length}
                    </p>
                    <h2
                      id="register-title"
                      className="mt-1 font-display text-2xl font-bold tracking-[-0.035em] text-white sm:text-3xl"
                    >
                      {step === 0 && 'Name your legend'}
                      {step === 1 && 'Secure your signal'}
                      {step === 2 && 'Choose your avatar'}
                    </h2>
                  </div>
                  <span className="hidden font-display text-3xl font-bold text-white/[0.06] sm:block">
                    0{step + 1}
                  </span>
                </div>

                <ol className="mt-6 grid grid-cols-3 gap-2" aria-label="Registration progress">
                  {STEPS.map((item, index) => {
                    const Icon = item.icon;
                    const complete = index < step;
                    const active = index === step;
                    return (
                      <li key={item.label}>
                        <div
                          className={`h-1 overflow-hidden rounded-full bg-white/7 ${
                            index <= step ? 'shadow-[0_0_12px_rgba(35,230,255,.12)]' : ''
                          }`}
                          aria-hidden="true"
                        >
                          <motion.div
                            className={`h-full rounded-full ${
                              complete ? 'bg-leaf' : active ? 'bg-cyan' : 'bg-transparent'
                            }`}
                            initial={false}
                            animate={{ width: index <= step ? '100%' : '0%' }}
                            transition={{ duration: 0.36 }}
                          />
                        </div>
                        <div
                          className={`mt-2 flex items-center gap-1.5 font-ui text-[9px] font-bold uppercase tracking-[0.1em] ${
                            active ? 'text-cyan' : complete ? 'text-leaf' : 'text-[#66778f]'
                          }`}
                          aria-current={active ? 'step' : undefined}
                        >
                          {complete ? <Check size={11} /> : <Icon size={11} />}
                          <span>{item.label}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div className="relative min-h-[22rem] overflow-hidden px-5 py-6 sm:px-8 sm:py-7">
                  <AnimatePresence mode="wait" custom={direction}>
                    <motion.div
                      key={step}
                      custom={direction}
                      variants={slideVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {step === 0 && (
                        <div>
                          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-cyan/15 bg-cyan/[0.045] p-4">
                            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan/10 text-cyan">
                              <UserRound size={18} />
                            </div>
                            <div>
                              <p className="font-display text-sm font-bold text-white">
                                Your public callsign
                              </p>
                              <p className="mt-1 text-xs leading-5 text-text-muted">
                                Other trainers will recognize you by this name across rankings,
                                battles, and the marketplace.
                              </p>
                            </div>
                          </div>

                          <label
                            htmlFor="register-username"
                            className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                          >
                            Trainer name
                          </label>
                          <div className="relative">
                            <AtSign
                              size={17}
                              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                            />
                            <input
                              id="register-username"
                              type="text"
                              name="username"
                              value={form.username}
                              onChange={handleChange}
                              required
                              minLength={3}
                              maxLength={20}
                              autoComplete="username"
                              className="game-input pl-11"
                              placeholder="RiftWalker"
                              aria-invalid={Boolean(fieldErrors.username)}
                              aria-describedby="username-help"
                              autoFocus
                            />
                          </div>
                          <div
                            id="username-help"
                            className="mt-2 flex items-center justify-between gap-3 text-xs"
                          >
                            <span className={fieldErrors.username ? 'text-ember-light' : 'text-text-muted'}>
                              {fieldErrors.username || '3–20 characters. Make it memorable.'}
                            </span>
                            <span
                              className={`font-mono tabular-nums ${
                                form.username.length > 20 ? 'text-ember' : 'text-[#708198]'
                              }`}
                            >
                              {form.username.length}/20
                            </span>
                          </div>
                        </div>
                      )}

                      {step === 1 && (
                        <div className="space-y-5">
                          <div>
                            <label
                              htmlFor="register-email"
                              className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                            >
                              Email signal
                            </label>
                            <div className="relative">
                              <Mail
                                size={17}
                                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                              />
                              <input
                                id="register-email"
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
                                aria-invalid={Boolean(fieldErrors.email)}
                                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                                autoFocus
                              />
                            </div>
                            {fieldErrors.email && (
                              <p id="email-error" className="mt-2 text-xs text-ember-light">
                                {fieldErrors.email}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="register-password"
                              className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                            >
                              Access key
                            </label>
                            <div className="relative">
                              <KeyRound
                                size={17}
                                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                              />
                              <input
                                id="register-password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                required
                                minLength={6}
                                autoComplete="new-password"
                                className="game-input px-11"
                                placeholder="At least 6 characters"
                                aria-invalid={Boolean(fieldErrors.password)}
                                aria-describedby="password-help"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((shown) => !shown)}
                                className="absolute right-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:bg-white/5 hover:text-white"
                                aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                              >
                                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                              </button>
                            </div>
                            <div id="password-help" className="mt-2">
                              <div className="flex gap-1.5" aria-hidden="true">
                                {[1, 2, 3, 4].map((point) => (
                                  <span
                                    key={point}
                                    className={`h-1 flex-1 rounded-full transition ${
                                      passwordStrength >= point
                                        ? passwordStrength <= 1
                                          ? 'bg-ember'
                                          : passwordStrength <= 2
                                            ? 'bg-gold'
                                            : 'bg-leaf'
                                        : 'bg-white/8'
                                    }`}
                                  />
                                ))}
                              </div>
                              <div className="mt-1.5 flex justify-between gap-3 text-[10px]">
                                <span
                                  className={
                                    fieldErrors.password ? 'text-ember-light' : 'text-text-muted'
                                  }
                                >
                                  {fieldErrors.password || 'Mix letters, numbers, or symbols.'}
                                </span>
                                <span className="font-ui font-bold uppercase tracking-wider text-[#8496ad]">
                                  {passwordStrength === 0 && 'Unrated'}
                                  {passwordStrength === 1 && 'Basic'}
                                  {passwordStrength === 2 && 'Fair'}
                                  {passwordStrength === 3 && 'Strong'}
                                  {passwordStrength === 4 && 'Elite'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="register-confirm"
                              className="mb-2 block font-ui text-[11px] font-bold uppercase tracking-[0.13em] text-[#b5c4d8]"
                            >
                              Confirm access key
                            </label>
                            <div className="relative">
                              <ShieldCheck
                                size={17}
                                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#657993]"
                              />
                              <input
                                id="register-confirm"
                                type={showPassword ? 'text' : 'password'}
                                name="confirmPassword"
                                value={form.confirmPassword}
                                onChange={handleChange}
                                required
                                autoComplete="new-password"
                                className="game-input pl-11"
                                placeholder="Repeat your access key"
                                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                                aria-describedby={
                                  fieldErrors.confirmPassword ? 'confirm-error' : undefined
                                }
                              />
                            </div>
                            {fieldErrors.confirmPassword && (
                              <p id="confirm-error" className="mt-2 text-xs text-ember-light">
                                {fieldErrors.confirmPassword}
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div>
                          <fieldset disabled={submitting || accountCreated}>
                            <legend className="sr-only">Choose a trainer avatar</legend>
                            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                              {AVATARS.map((option) => {
                                const selected = option.id === avatar;
                                return (
                                  <motion.button
                                    key={option.id}
                                    type="button"
                                    onClick={() => {
                                      setAvatar(option.id);
                                      sound('click');
                                    }}
                                    className={`relative rounded-2xl border p-2.5 text-center transition sm:p-3 ${
                                      selected
                                        ? 'border-cyan/55 bg-cyan/[0.09] shadow-[0_0_25px_rgba(35,230,255,.1)]'
                                        : 'border-white/9 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]'
                                    }`}
                                    aria-pressed={selected}
                                    whileHover={{ y: -3 }}
                                    whileTap={{ scale: 0.97 }}
                                  >
                                    {selected && (
                                      <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-cyan text-[#06101a]">
                                        <Check size={11} strokeWidth={3} />
                                      </span>
                                    )}
                                    <span
                                      className={`mx-auto grid aspect-square w-full max-w-[4.6rem] place-items-center rounded-2xl bg-gradient-to-br text-4xl sm:text-5xl ${option.aura}`}
                                      aria-hidden="true"
                                    >
                                      {option.glyph}
                                    </span>
                                    <span
                                      className={`mt-2 block truncate font-ui text-[9px] font-bold uppercase tracking-[0.1em] ${
                                        selected ? 'text-cyan' : 'text-text-muted'
                                      }`}
                                    >
                                      {option.name}
                                    </span>
                                  </motion.button>
                                );
                              })}
                            </div>
                          </fieldset>

                          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-white/9 bg-[#07101d]/58 p-4">
                            <div
                              className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-3xl ${selectedAvatar.aura}`}
                              aria-hidden="true"
                            >
                              {selectedAvatar.glyph}
                            </div>
                            <div className="min-w-0">
                              <p className="font-ui text-[9px] font-bold uppercase tracking-[0.15em] text-cyan">
                                Trainer preview
                              </p>
                              <p className="truncate font-display text-lg font-bold text-white">
                                {form.username.trim() || 'Unnamed Trainer'}
                              </p>
                              <p className="truncate text-xs text-text-muted">
                                {selectedAvatar.name} · {form.email}
                              </p>
                            </div>
                          </div>

                          <AnimatePresence>
                            {(error || avatarWarning) && (
                              <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                role="alert"
                                className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
                                  avatarWarning
                                    ? 'border-gold/30 bg-gold/[0.08] text-gold-light'
                                    : 'border-ember/30 bg-ember/[0.08] text-ember-light'
                                }`}
                              >
                                {avatarWarning || error}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-3 border-t border-white/8 bg-[#08101d]/42 px-5 py-4 sm:px-8">
                  {step > 0 && !accountCreated && (
                    <button
                      type="button"
                      onClick={() => goToStep(step - 1)}
                      disabled={submitting}
                      className="game-button game-button-secondary shrink-0"
                    >
                      <ArrowLeft size={16} />
                      <span className="hidden sm:inline">Back</span>
                    </button>
                  )}
                  <motion.button
                    type="submit"
                    disabled={
                      submitting ||
                      (step === 0 && !form.username.trim()) ||
                      (step === 1 &&
                        (!form.email || !form.password || !form.confirmPassword))
                    }
                    className="game-button ml-auto min-w-[10.5rem] sm:min-w-[12rem]"
                    whileTap={{ scale: submitting ? 1 : 0.985 }}
                  >
                    {submitting ? (
                      <>
                        <span
                          className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                          aria-hidden="true"
                        />
                        Forging profile
                      </>
                    ) : accountCreated ? (
                      <>
                        Continue safely
                        <ArrowRight size={16} />
                      </>
                    ) : step < STEPS.length - 1 ? (
                      <>
                        Continue
                        <ArrowRight size={16} />
                      </>
                    ) : (
                      <>
                        Begin adventure
                        <Sparkles size={16} />
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            </div>

            <p className="mt-4 text-center text-xs text-text-muted lg:hidden">
              Already a trainer?{' '}
              <Link to="/login" className="font-semibold text-cyan hover:text-white">
                Sign in
              </Link>
            </p>
          </motion.section>
        </div>
      </div>
    </main>
  );
}
