import { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, List, Grid, AlertTriangle, Loader2, RefreshCw, AlertCircle } from 'lucide-react';
import { useFavorites } from '../../contexts/FavoritesContext';

const FavoritesList = () => {
  const { favorites, loading, error, removeFromFavorites, clearError, isServerAvailable } = useFavorites();
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState('recent'); // 'recent', 'id', 'name'
  const [sortedFavorites, setSortedFavorites] = useState([]);
  const [deletingIds, setDeletingIds] = useState([]); // Track IDs being deleted
  
  // Update sorted favorites when favorites or sort method changes
  useEffect(() => {
    if (!favorites || !Array.isArray(favorites)) return;
    
    const sorted = [...favorites].sort((a, b) => {
      switch (sortBy) {
        case 'id':
          return Number(a.id) - Number(b.id);
        case 'name':
          return a.name.localeCompare(b.name);
        case 'recent':
        default:
          return new Date(b.addedAt || 0) - new Date(a.addedAt || 0);
      }
    });
    
    setSortedFavorites(sorted);
  }, [favorites, sortBy]);
  
  // Auto-clear errors after 5 seconds
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        clearError();
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [error, clearError]);
  
  const handleRemoveFavorite = useCallback(async (e, id) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Prevent event bubbling
    
    if (deletingIds.includes(id)) return; // Prevent multiple clicks
    
    if (window.confirm('Remove this Pokémon from favorites?')) {
      try {
        // Track this ID as being deleted
        setDeletingIds(prev => [...prev, id]);
        
        // Remove from favorites
        await removeFromFavorites(id);
      } catch (error) {
        console.error('Error removing favorite:', error);
      } finally {
        // Remove the ID from the deleting list
        setDeletingIds(prev => prev.filter(item => item !== id));
      }
    }
  }, [removeFromFavorites, deletingIds]);
  
  // Handle sort change
  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };
  
  // Empty state when no favorites
  const renderEmptyState = () => (
    <div className="text-center py-12">
      <div className="mb-4">
        <Heart size={48} className="mx-auto text-primary opacity-50" />
      </div>
      <h3 className="text-xl mb-2">No favorites yet</h3>
      <p className="mb-4">Start adding Pokémon to your favorites collection</p>
      <Link to="/" className="pixel-btn">
        Explore Pokédex
      </Link>
    </div>
  );
  
  // Loading state
  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
        <p className="mt-4">Loading your favorites...</p>
      </div>
    );
  }
  
  return (
    <div className="favorites-container">
      <div className="mb-8 text-center">
        <h2 className="text-3xl cyberpunk-glow">FAVORITE POKÉMON</h2>
        <p className="mt-2">Your personal collection of cyber-enhanced Pokémon</p>
        
        {/* Show server status when not available */}
        {!isServerAvailable && (
          <div className="mt-4 bg-dark bg-opacity-70 border border-warning p-2 rounded inline-flex items-center text-sm">
            <AlertCircle size={16} className="text-warning mr-2" />
            <span>Using local data - server connection unavailable</span>
          </div>
        )}
      </div>
      
      {/* Show error messages */}
      {error && (
        <div className="mb-4 bg-dark bg-opacity-70 border border-primary p-3 rounded flex items-start">
          <AlertTriangle size={20} className="text-primary mr-2 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-primary">{error}</p>
            <p className="text-xs mt-1 text-secondary">This message will disappear in a few seconds</p>
          </div>
        </div>
      )}
      
      {!favorites || favorites.length === 0 ? renderEmptyState() : (
        <>
          {/* Controls - Sort and View Toggle */}
          <div className="flex flex-col sm:flex-row justify-between mb-6">
            <div className="sort-controls mb-4 sm:mb-0">
              <label className="mr-2">Sort by:</label>
              <select 
                value={sortBy}
                onChange={handleSortChange}
                className="bg-transparent border border-secondary rounded px-2 py-1"
              >
                <option value="recent">Recently Added</option>
                <option value="id">Pokémon ID</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>
            
            <div className="view-controls flex space-x-2">
              <button 
                className={`p-2 rounded ${viewMode === 'grid' ? 'cyberpunk-border' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid View"
                aria-label="Grid View"
              >
                <Grid size={20} />
              </button>
              <button 
                className={`p-2 rounded ${viewMode === 'list' ? 'cyberpunk-border' : ''}`}
                onClick={() => setViewMode('list')}
                title="List View"
                aria-label="List View"
              >
                <List size={20} />
              </button>
            </div>
          </div>
          
          {/* Favorites Display */}
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {sortedFavorites.map(pokemon => (
                <Link 
                  key={pokemon.id}
                  to={`/pokemon/${pokemon.id}`}
                  className="pokemon-card relative"
                >
                  <div className="p-4">
                    <div className="relative">
                      <img 
                        src={pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-32 h-32 mx-auto"
                      />
                      
                      <button 
                        className="absolute top-0 right-0 p-2 text-primary hover:text-red-500 transition-colors"
                        onClick={(e) => handleRemoveFavorite(e, pokemon.id)}
                        title="Remove from favorites"
                        aria-label="Remove from favorites"
                        disabled={deletingIds.includes(pokemon.id)}
                      >
                        {deletingIds.includes(pokemon.id) ? (
                          <Loader2 size={20} className="animate-spin" />
                        ) : (
                          <Trash2 size={20} />
                        )}
                      </button>
                    </div>
                    
                    <div className="mt-2">
                      <h3 className="text-center text-lg capitalize cyberpunk-glow">
                        #{pokemon.id} {pokemon.name}
                      </h3>
                      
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
                      
                      <div className="mt-2 text-xs text-center text-secondary">
                        Added: {new Date(pokemon.addedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {sortedFavorites.map(pokemon => (
                <Link 
                  key={pokemon.id}
                  to={`/pokemon/${pokemon.id}`}
                  className="pokemon-card block"
                >
                  <div className="p-3 flex items-center">
                    <img 
                      src={pokemon.sprite} 
                      alt={pokemon.name}
                      className="w-16 h-16"
                    />
                    
                    <div className="ml-4 flex-grow">
                      <h3 className="text-lg capitalize cyberpunk-glow">
                        #{pokemon.id} {pokemon.name}
                      </h3>
                      
                      <div className="flex gap-2 mt-1">
                        {pokemon.types.map(type => (
                          <span 
                            key={type.type.name} 
                            className={`type-${type.type.name} px-2 py-1 rounded text-xs uppercase`}
                          >
                            {type.type.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end">
                      <button 
                        className="p-2 text-primary hover:text-red-500 transition-colors"
                        onClick={(e) => handleRemoveFavorite(e, pokemon.id)}
                        title="Remove from favorites"
                        aria-label="Remove from favorites"
                        disabled={deletingIds.includes(pokemon.id)}
                      >
                        {deletingIds.includes(pokemon.id) ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                      
                      <span className="text-xs text-secondary mt-2">
                        {new Date(pokemon.addedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default FavoritesList;