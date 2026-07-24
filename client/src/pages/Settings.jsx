import {
  Accessibility,
  Bell,
  Check,
  Eye,
  Gamepad2,
  Info,
  LayoutPanelLeft,
  Monitor,
  Music2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TestTube2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import GameModal from '../components/GameModal';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import useUI from '../hooks/useUI';

export default function Settings() {
  const {
    audioEnabled,
    setAudioEnabled,
    toggleAudio,
    previewSound,
    effectsEnabled,
    setEffectsEnabled,
    volume,
    setVolume,
    sidebarCollapsed,
    setSidebarCollapsed,
    notify,
    sound,
  } = useUI();
  const [resetOpen, setResetOpen] = useState(false);
  const prefersReducedMotion = useMemo(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const toggleSound = async () => {
    const result = await toggleAudio();
    if (result.enabled) {
      notify({
        type: 'success',
        title: 'Interface audio enabled',
        message: 'The confirmation chime verifies that sound is working.',
      });
    } else if (!audioEnabled) {
      if (result.supported) {
        notify({
          type: 'error',
          title: 'Audio permission blocked',
          message: 'Allow sound for this site in your browser settings, then try again.',
        });
      } else {
        notify({
          type: 'error',
          title: 'Audio unavailable',
          message: 'This browser does not support the Web Audio API.',
        });
      }
    }
  };

  const resetPreferences = () => {
    setAudioEnabled(false);
    setEffectsEnabled(true);
    setVolume(55);
    setSidebarCollapsed(false);
    setResetOpen(false);
    notify({
      type: 'info',
      title: 'Preferences restored',
      message: 'The interface has returned to its default configuration.',
    });
  };

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="System configuration"
        title="Game Settings"
        description="Tune motion, interface sound, navigation density, and accessibility preferences for your device."
        actions={
          <button
            type="button"
            className="game-button game-button-secondary"
            onClick={() => setResetOpen(true)}
          >
            <RotateCcw size={16} />
            Reset preferences
          </button>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_.72fr]">
        <div className="space-y-5">
          <SettingsSection
            icon={Gamepad2}
            eyebrow="Experience"
            title="Game interface"
            description="Control the presentation layer without changing gameplay."
          >
            <SettingRow
              icon={Sparkles}
              title="Ambient visual effects"
              description="Particles, floating elements, and cinematic page transitions."
              control={
                <Toggle
                  checked={effectsEnabled}
                  onChange={() => {
                    setEffectsEnabled((enabled) => !enabled);
                    sound('click');
                  }}
                  label="Ambient visual effects"
                />
              }
            />
            <SettingRow
              icon={LayoutPanelLeft}
              title="Compact desktop navigation"
              description="Collapse the sidebar to icons and give gameplay more screen space."
              control={
                <Toggle
                  checked={sidebarCollapsed}
                  onChange={() => {
                    setSidebarCollapsed((collapsed) => !collapsed);
                    sound('click');
                  }}
                  label="Compact desktop navigation"
                />
              }
            />
            <SettingRow
              icon={Monitor}
              title="Dark fantasy display"
              description="Poketra uses a fixed high-contrast dark theme designed for game sessions."
              control={
                <span className="flex items-center gap-2 rounded-full border border-leaf/20 bg-leaf/10 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-wider text-leaf">
                  <Check size={12} /> Active
                </span>
              }
              last
            />
          </SettingsSection>

          <SettingsSection
            icon={Music2}
            eyebrow="Audio"
            title="Sound architecture"
            description="Lightweight synthesized feedback is used so no external audio files are required."
          >
            <SettingRow
              icon={audioEnabled ? Volume2 : VolumeX}
              title="Interface sound cues"
              description="Feedback for buttons, rewards, errors, and battle actions."
              control={
                <Toggle
                  checked={audioEnabled}
                  onChange={toggleSound}
                  label="Interface sound cues"
                />
              }
            />
            <div className="px-4 py-5 sm:px-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl border border-white/7 bg-white/[0.025] p-2.5 text-cyan">
                  <SlidersHorizontal size={18} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white">Effects volume</p>
                      <p className="mt-0.5 text-xs text-text-muted">Applies to all interface cues.</p>
                    </div>
                    <span className="font-display text-sm font-bold text-cyan">{volume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={volume}
                    onChange={(event) => setVolume(Number(event.target.value))}
                    onPointerUp={(event) => {
                      void previewSound('click', Number(event.currentTarget.value));
                    }}
                    onKeyUp={(event) => {
                      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                        void previewSound('click', Number(event.currentTarget.value));
                      }
                    }}
                    disabled={!audioEnabled}
                    className="mt-4 h-1.5 w-full cursor-pointer accent-cyan disabled:cursor-not-allowed disabled:opacity-35"
                    aria-label="Effects volume"
                  />
                </div>
              </div>
            </div>
            <div className="border-t border-white/6 px-4 py-4 sm:px-5">
              <button
                type="button"
                className="game-button game-button-secondary w-full"
                disabled={!audioEnabled || volume === 0}
                onClick={async () => {
                  const played = await previewSound('reward');
                  notify({
                    type: played ? 'success' : 'error',
                    title: played ? 'Sound test played' : 'Sound test blocked',
                    message: played
                      ? `A reward chime played at ${volume}% volume.`
                      : 'Check this site’s sound permission and your device output.',
                  });
                }}
              >
                <TestTube2 size={16} />
                Test sound
              </button>
            </div>
          </SettingsSection>

          <SettingsSection
            icon={Accessibility}
            eyebrow="Accessibility"
            title="Comfort & clarity"
            description="Poketra respects operating-system accessibility preferences."
          >
            <SettingRow
              icon={Eye}
              title="Reduced-motion preference"
              description={
                prefersReducedMotion
                  ? 'Detected from your system. Non-essential motion is minimized automatically.'
                  : 'Not enabled at system level. You can disable ambient effects above at any time.'
              }
              control={
                <span className={`rounded-full border px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-wider ${
                  prefersReducedMotion
                    ? 'border-gold/20 bg-gold/10 text-gold'
                    : 'border-white/8 bg-white/[0.025] text-text-muted'
                }`}>
                  {prefersReducedMotion ? 'Detected' : 'Standard'}
                </span>
              }
            />
            <SettingRow
              icon={ShieldCheck}
              title="High-contrast focus rings"
              description="Keyboard focus remains visible on all interactive controls."
              control={
                <span className="flex items-center gap-2 rounded-full border border-leaf/20 bg-leaf/10 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-wider text-leaf">
                  <Check size={12} /> Always on
                </span>
              }
            />
            <SettingRow
              icon={Bell}
              title="Accessible notifications"
              description="Success, error, and reward messages are announced to assistive technology."
              control={
                <span className="flex items-center gap-2 rounded-full border border-leaf/20 bg-leaf/10 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-wider text-leaf">
                  <Check size={12} /> Always on
                </span>
              }
              last
            />
          </SettingsSection>
        </div>

        <div className="space-y-5">
          <section className="glass-card rounded-3xl p-5">
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-xl border border-cyan/15 bg-cyan/10 p-2.5 text-cyan">
                <Info size={19} />
              </div>
              <div>
                <p className="hud-label">Runtime</p>
                <h2 className="section-title mt-1">System information</h2>
              </div>
            </div>
            <div className="space-y-1">
              <InfoRow label="Client" value="React + Vite" />
              <InfoRow label="API route" value={import.meta.env.VITE_API_URL || '/api'} />
              <InfoRow label="Theme" value="Riftbound Dark" />
              <InfoRow label="Motion engine" value="Framer Motion" />
              <InfoRow label="Game data" value="MongoDB + PokéAPI" />
            </div>
          </section>

          <section className="relative overflow-hidden rounded-3xl border border-violet/20 bg-gradient-to-br from-violet/12 via-[#111827] to-cyan/[0.045] p-5">
            <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-violet/15 blur-3xl" />
            <div className="relative">
              <div className="mb-4 inline-flex rounded-2xl border border-violet/20 bg-violet/10 p-3 text-violet">
                <Gamepad2 size={24} />
              </div>
              <h2 className="font-display text-lg font-bold">Active preference profile</h2>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                These values reflect the preferences currently applied on this device.
              </p>
              <div className="mt-5 space-y-1 rounded-2xl border border-white/7 bg-black/15 p-2">
                <InfoRow label="Visual effects" value={effectsEnabled ? 'Enabled' : 'Reduced'} />
                <InfoRow
                  label="System motion"
                  value={prefersReducedMotion ? 'Reduced motion' : 'Standard motion'}
                />
                <InfoRow
                  label="Interface audio"
                  value={audioEnabled ? `Enabled · ${volume}%` : 'Muted'}
                />
                <InfoRow
                  label="Desktop navigation"
                  value={sidebarCollapsed ? 'Compact' : 'Expanded'}
                />
              </div>
            </div>
          </section>

          <section className="glass-card rounded-3xl p-5">
            <p className="hud-label">Privacy & security</p>
            <h2 className="section-title mt-1">Trainer session</h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Your interface preferences stay in this browser. Authentication continues to use the
              existing secured trainer session.
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-leaf/15 bg-leaf/[0.055] px-4 py-3">
              <div className="flex items-center gap-3">
                <ShieldCheck size={18} className="text-leaf" />
                <div>
                  <p className="text-xs font-semibold">Authenticated session active</p>
                  <p className="text-[10px] text-text-muted">Protected route access granted</p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <GameModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Restore interface defaults?"
        description="This only resets local visual and audio preferences."
        footer={
          <div className="flex gap-3">
            <button type="button" className="game-button game-button-secondary flex-1" onClick={() => setResetOpen(false)}>
              Keep settings
            </button>
            <button type="button" className="game-button flex-1" onClick={resetPreferences}>
              Restore defaults
            </button>
          </div>
        }
      >
        <p className="text-sm leading-relaxed text-text-muted">
          Your trainer account, collection, progress, inventory, and game data will not be affected.
        </p>
      </GameModal>
    </PageTransition>
  );
}

function SettingsSection({ icon: Icon, eyebrow, title, description, children }) {
  return (
    <section className="glass-card overflow-hidden rounded-3xl">
      <div className="flex items-start gap-3 border-b border-white/6 p-5">
        <div className="rounded-xl border border-cyan/15 bg-cyan/[0.07] p-2.5 text-cyan">
          <Icon size={19} />
        </div>
        <div>
          <p className="hud-label">{eyebrow}</p>
          <h2 className="section-title mt-1">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-text-muted">{description}</p>
        </div>
      </div>
      <div className="divide-y divide-white/6">{children}</div>
    </section>
  );
}

function SettingRow({ icon: Icon, title, description, control }) {
  return (
    <div className="flex items-center gap-3 px-4 py-4 sm:px-5">
      <div className="rounded-xl border border-white/7 bg-white/[0.025] p-2.5 text-text-muted">
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-text-muted">{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-7 w-12 rounded-full border transition ${
        checked
          ? 'border-cyan/40 bg-cyan/25 shadow-[0_0_18px_rgba(35,230,255,.12)]'
          : 'border-white/10 bg-black/30'
      }`}
    >
      <span
        className={`absolute top-1 h-[1.1rem] w-[1.1rem] rounded-full transition ${
          checked
            ? 'left-[1.6rem] bg-cyan shadow-[0_0_10px_rgba(35,230,255,.7)]'
            : 'left-1 bg-slate-500'
        }`}
      />
    </button>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl px-3 py-2.5 transition hover:bg-white/[0.025]">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="max-w-[65%] truncate font-ui text-xs font-bold text-white">{value}</span>
    </div>
  );
}
