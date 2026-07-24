import { motion } from 'framer-motion';
import { ChevronRight, CircleAlert, Heart, LoaderCircle, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { setPokemonFavorite } from '../services/pokemonService';
import { getDisplayName, getFieldTier } from '../utils/pokemon';
import PokemonImage from './PokemonImage';
import TypeBadge from './TypeBadge';

export default function PokemonCard({
  pokemon,
  index = 0,
  selectable = false,
  onSelect,
  onFavoriteChange,
}) {
  const [favorite, setFavorite] = useState(Boolean(pokemon.favorite));
  const [favoritePending, setFavoritePending] = useState(false);
  const [favoriteError, setFavoriteError] = useState('');
  const fieldTier = getFieldTier(pokemon);
  const hp = Math.max(0, Math.round((pokemon.hp / pokemon.maxHp) * 100));
  const xpTarget = pokemon.level * 25;
  const xp = Math.min(100, Math.round((pokemon.xp / xpTarget) * 100));

  useEffect(() => {
    setFavorite(Boolean(pokemon.favorite));
    setFavoriteError('');
  }, [pokemon._id, pokemon.favorite]);

  const handleFavorite = async () => {
    if (favoritePending) return;

    const nextFavorite = !favorite;
    setFavoritePending(true);
    setFavoriteError('');

    try {
      const { data } = await setPokemonFavorite(pokemon._id, nextFavorite);
      const savedFavorite = Boolean(data.favorite);
      setFavorite(savedFavorite);
      onFavoriteChange?.(String(pokemon._id), savedFavorite);
    } catch (error) {
      setFavoriteError(
        error.response?.data?.message || 'Favorite could not be saved. Try again.',
      );
    } finally {
      setFavoritePending(false);
    }
  };

  const content = (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.035, 0.25), duration: 0.35 }}
      whileHover={{ rotateX: -1.5, rotateY: 1.5 }}
      className={`pokemon-card-premium rarity-${fieldTier} group relative h-full overflow-hidden rounded-2xl border p-4 transition duration-300`}
    >
      <div className="absolute left-3 top-3 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/35 px-2 py-1 backdrop-blur">
        <Sparkles size={10} className={fieldTier === 'legendary' ? 'text-gold' : 'text-cyan'} />
        <span className="font-ui text-[9px] font-bold uppercase tracking-wider text-white/75">
          {fieldTier} tier
        </span>
      </div>

      <div className="relative mt-5 flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-b from-white/[0.055] to-transparent">
        <div className="absolute h-2/3 w-2/3 rounded-full bg-[rgba(var(--rarity),.12)] blur-2xl transition group-hover:bg-[rgba(var(--rarity),.19)]" />
        <PokemonImage
          src={pokemon.sprite}
          alt={getDisplayName(pokemon)}
          loading="lazy"
          className="relative z-10 h-[82%] w-[82%] object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,.42)] transition duration-500 group-hover:-translate-y-2 group-hover:scale-110"
        />
        <span className="absolute bottom-2 right-2 rounded-lg border border-white/10 bg-black/35 px-2 py-1 font-display text-[10px] font-bold text-white/80 backdrop-blur">
          LV {pokemon.level}
        </span>
      </div>

      <div className="mt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-display text-sm font-bold capitalize text-white">
              {getDisplayName(pokemon)}
            </h3>
            <p className="font-ui text-[10px] uppercase tracking-wider text-text-muted">
              #{String(pokemon.pokedexId).padStart(3, '0')}
              {pokemon.isStarter ? ' · bonded starter' : ''}
              {pokemon.listedForSale ? ' · market listed' : ''}
            </p>
          </div>
          <ChevronRight
            size={17}
            className="mt-1 shrink-0 text-text-muted transition group-hover:translate-x-1 group-hover:text-cyan"
          />
        </div>

        <div className="mt-2 flex flex-wrap gap-1">
          {pokemon.types.map((type) => (
            <TypeBadge key={type} type={type} compact />
          ))}
        </div>

        <div className="mt-3 space-y-2">
          <div>
            <div className="mb-1 flex justify-between text-[9px] font-semibold uppercase tracking-wider text-text-muted">
              <span>Vitality</span>
              <span>{pokemon.hp}/{pokemon.maxHp}</span>
            </div>
            <div className="progress-track !h-1.5">
              <div
                className={`h-full rounded-full transition-all ${
                  hp > 50 ? 'bg-gradient-to-r from-leaf to-cyan' : hp > 20 ? 'bg-gold' : 'bg-ember'
                }`}
                style={{ width: `${hp}%` }}
              />
            </div>
          </div>
          <div>
            <div className="progress-track !h-1">
              <div className="progress-fill" style={{ width: `${xp}%` }} />
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1 border-t border-white/6 pt-3 text-[9px] text-text-muted">
          <span className="flex items-center gap-1"><Swords size={10} /> {pokemon.attack}</span>
          <span className="flex items-center justify-center gap-1"><Shield size={10} /> {pokemon.defense}</span>
          <span className="flex items-center justify-end gap-1"><Zap size={10} /> {pokemon.speed}</span>
        </div>
      </div>
    </motion.article>
  );

  return (
    <div className="relative h-full">
      {selectable ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelect?.(pokemon)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect?.(pokemon);
            }
          }}
          className="block h-full w-full text-left"
        >
          {content}
        </div>
      ) : (
        <Link to={`/pokemon/${pokemon._id}`} className="block h-full">
          {content}
        </Link>
      )}

      <button
        type="button"
        className={`absolute right-3 top-3 z-20 grid h-8 w-8 place-items-center rounded-full border bg-black/55 transition disabled:cursor-wait disabled:opacity-70 ${
          favorite
            ? 'border-ember/35 text-ember shadow-[0_0_14px_rgba(255,73,108,.18)]'
            : 'border-white/10 text-white/45 hover:border-ember/25 hover:text-ember'
        }`}
        aria-label={
          favoritePending
            ? `Saving ${getDisplayName(pokemon)} favorite`
            : `${favorite ? 'Remove' : 'Add'} ${getDisplayName(pokemon)} ${favorite ? 'from' : 'to'} favorites`
        }
        aria-pressed={favorite}
        aria-busy={favoritePending}
        disabled={favoritePending}
        onClick={handleFavorite}
      >
        {favoritePending ? (
          <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
        ) : (
          <Heart size={13} fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
        )}
      </button>

      {favoriteError && (
        <div
          role="alert"
          className="absolute right-2 top-12 z-30 flex max-w-44 items-start gap-1.5 rounded-lg border border-ember/30 bg-[#160b13]/95 px-2.5 py-2 text-[10px] leading-4 text-rose-100 shadow-xl backdrop-blur"
        >
          <CircleAlert size={12} className="mt-0.5 shrink-0 text-ember" aria-hidden="true" />
          <span>{favoriteError}</span>
        </div>
      )}
    </div>
  );
}
