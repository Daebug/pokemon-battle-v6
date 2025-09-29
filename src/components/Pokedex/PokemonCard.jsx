import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ExternalLink, Zap, Loader2 } from 'lucide-react';
import { useFavorites } from '../../contexts/FavoritesContext';

const PokemonCard = ({ pokemon }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const isFav = isFavorite(pokemon.id);
  
  const handleFavoriteClick = async (e) => {
    e.preventDefault(); // Prevent navigation
    
    if (favoriteLoading) return; // Prevent multiple clicks
    
    setFavoriteLoading(true);
    try {
      if (isFav) {
        await removeFromFavorites(pokemon.id);
      } else {
        await addToFavorites(pokemon);
      }
    } catch (error) {
      console.error("Error toggling favorite status:", error);
    } finally {
      setFavoriteLoading(false);
    }
  };
  
  return (
    <Link 
      to={`/pokemon/${pokemon.id}`}
      className="pokemon-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`p-4 ${isHovered ? 'glitch-effect' : ''}`}>
        <div className="relative">
          <img 
            src={isHovered && pokemon.sprites.front_shiny ? pokemon.sprites.front_shiny : pokemon.sprites.front_default} 
            alt={pokemon.name}
            className="w-32 h-32 mx-auto"
          />
          
          <button 
            className="absolute top-0 right-0 p-2 cyberpunk-glow"
            onClick={handleFavoriteClick}
            aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
            disabled={favoriteLoading}
          >
            {favoriteLoading ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <Heart 
                size={20} 
                fill={isFav ? 'var(--color-primary)' : 'none'} 
                color={isFav ? 'var(--color-primary)' : 'var(--color-light)'}
              />
            )}
          </button>
        </div>
        
        <div className="mt-2">
          <h3 className="text-center text-lg capitalize cyberpunk-glow">#{pokemon.id} {pokemon.name}</h3>
          
          <div className="flex justify-center gap-2 mt-2">
            {pokemon.types.map(type => (
              <span 
                key={type.type.name} 
                className={`type-${type.type.name} px-2 py-1 rounded text-xs uppercase`}
              >
                {type.type.name}
              </span>
            ))}
          </div>
          
          <div className={`mt-4 flex items-center justify-between ${isHovered ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
            <span className="flex items-center gap-1">
              <Zap size={16} />
              {pokemon.stats.find(stat => stat.stat.name === 'hp').base_stat} HP
            </span>
            
            <span className="flex items-center gap-1">
              <ExternalLink size={16} />
              Details
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default PokemonCard;