export default function PageHeader({ eyebrow, title, description, actions, children }) {
  return (
    <header className="relative mb-7 overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-r from-slate-dark/80 via-panel/70 to-violet/10 px-5 py-6 shadow-2xl sm:px-7 sm:py-7">
      <div className="floating-orb -right-8 -top-12 h-40 w-40 bg-violet/30 blur-3xl" />
      <div className="floating-orb -bottom-16 right-1/3 h-32 w-32 bg-cyan/15 blur-3xl [animation-delay:-4s]" />
      <div className="noise" />
      <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="page-title text-gradient">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted sm:text-base">
              {description}
            </p>
          )}
          {children}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

