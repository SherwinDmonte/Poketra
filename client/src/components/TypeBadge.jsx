const TYPE_STYLES = {
  normal: 'from-slate-500 to-slate-600',
  fire: 'from-orange-500 to-red-500',
  water: 'from-blue-500 to-cyan-500',
  grass: 'from-emerald-500 to-green-600',
  electric: 'from-yellow-400 to-amber-500',
  ice: 'from-cyan-300 to-blue-400',
  fighting: 'from-red-600 to-rose-800',
  poison: 'from-purple-500 to-fuchsia-600',
  ground: 'from-amber-500 to-orange-700',
  flying: 'from-sky-400 to-indigo-400',
  psychic: 'from-pink-500 to-violet-500',
  bug: 'from-lime-500 to-green-600',
  rock: 'from-yellow-600 to-stone-600',
  ghost: 'from-violet-600 to-purple-900',
  dragon: 'from-indigo-500 to-violet-700',
  dark: 'from-slate-600 to-slate-900',
  steel: 'from-slate-400 to-slate-600',
  fairy: 'from-pink-300 to-fuchsia-400',
};

export default function TypeBadge({ type, compact = false }) {
  return (
    <span
      className={`type-chip bg-gradient-to-r ${TYPE_STYLES[type] || TYPE_STYLES.normal} ${
        compact ? '!px-2 !py-0.5 !text-[9px]' : ''
      }`}
    >
      {type}
    </span>
  );
}

