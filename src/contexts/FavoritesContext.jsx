import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { getFavorites, addFavorite, removeFavorite } from '../services/api';
import { 
  getFavoritesFromStorage, 
  addFavoriteToStorage, 
  removeFavoriteFromStorage,
  saveFavoritesToStorage
} from '../services/localStorage';

const FavoritesContext = createContext();

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoritesProvider');
  }
  return context;
};

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isServerAvailable, setIsServerAvailable] = useState(true);
  
  // Load favorites when component mounts
  useEffect(() => {
    const loadFavorites = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Try to get favorites from server
        console.log('Fetching favorites from server...');
        const serverFavorites = await getFavorites();
        
        if (serverFavorites && serverFavorites.length > 0) {
          console.log('Successfully retrieved favorites from server:', serverFavorites);
          setFavorites(serverFavorites);
          setIsServerAvailable(true);
          
          // Sync with localStorage as backup
          saveFavoritesToStorage(serverFavorites);
        } else {
          console.log('Server returned empty favorites array, checking localStorage...');
          // Fall back to localStorage if server returned empty
          const storedFavorites = getFavoritesFromStorage();
          setFavorites(storedFavorites);
          
          // If localStorage has favorites but server doesn't, try to sync
          if (storedFavorites.length > 0 && isServerAvailable) {
            console.log('Attempting to sync localStorage favorites to server...');
            // You could implement syncing here if needed
          }
        }
      } catch (err) {
        console.error('Error loading favorites from server:', err);
        setIsServerAvailable(false);
        
        // Fall back to localStorage
        console.log('Falling back to localStorage for favorites');
        const storedFavorites = getFavoritesFromStorage();
        setFavorites(storedFavorites);
        setError('Could not connect to server. Using local data instead.');
      } finally {
        setLoading(false);
      }
    };
    
    loadFavorites();
  }, []);
  
  // Check if a Pokemon is in favorites
  const isFavorite = useCallback((id) => {
    return favorites.some(fav => Number(fav.id) === Number(id));
  }, [favorites]);
  
  // Add a Pokemon to favorites
  const addToFavorites = useCallback(async (pokemon) => {
    if (!pokemon || !pokemon.id) {
      console.error('Invalid Pokemon data provided');
      return;
    }
    
    // First, check if already in favorites
    if (isFavorite(pokemon.id)) {
      console.log(`Pokemon with ID ${pokemon.id} is already in favorites`);
      return;
    }
    
    try {
      // Create a simplified pokemon object for favorites
      const simplifiedPokemon = {
        id: Number(pokemon.id), // Ensure numeric ID
        name: pokemon.name,
        sprite: pokemon.sprites.front_default,
        types: pokemon.types,
        addedAt: new Date().toISOString()
      };
      
      // Optimistic UI update
      setFavorites(prev => [...prev, simplifiedPokemon]);
      
      // Try server first if available
      if (isServerAvailable) {
        try {
          console.log('Adding favorite to server:', simplifiedPokemon);
          const serverResponse = await addFavorite(pokemon);
          console.log('Server response for add favorite:', serverResponse);
          
          // If server returns a different structure (e.g., with a different ID format),
          // update the UI to match
          if (serverResponse && serverResponse.id !== undefined) {
            setFavorites(prev => prev.map(fav => 
              Number(fav.id) === Number(simplifiedPokemon.id) ? 
              { ...serverResponse, addedAt: serverResponse.addedAt || simplifiedPokemon.addedAt } : 
              fav
            ));
          }
        } catch (err) {
          console.error('Server error when adding favorite, falling back to localStorage:', err);
          setIsServerAvailable(false);
          
          // Add to localStorage as fallback
          addFavoriteToStorage(pokemon);
        }
      } else {
        // Add directly to localStorage if server is known to be unavailable
        console.log('Server unavailable, adding favorite to localStorage only');
        addFavoriteToStorage(pokemon);
      }
    } catch (err) {
      console.error('Error adding favorite:', err);
      
      // Revert the optimistic UI update on error
      setFavorites(prev => prev.filter(fav => Number(fav.id) !== Number(pokemon.id)));
      
      // Set error message
      setError('Failed to add to favorites. Please try again.');
    }
  }, [favorites, isServerAvailable, isFavorite]);
  
  // Remove a Pokemon from favorites
  const removeFromFavorites = useCallback(async (id) => {
    if (!id) {
      console.error('Invalid Pokemon ID provided');
      return;
    }
    
    // First, check if in favorites
    if (!isFavorite(id)) {
      console.log(`Pokemon with ID ${id} is not in favorites`);
      return;
    }
    
    try {
      // Get the exact Pokemon object from favorites to have the correct ID format
      const pokemonToRemove = favorites.find(fav => Number(fav.id) === Number(id));
      
      if (!pokemonToRemove) {
        console.error(`Could not find Pokemon with ID ${id} in favorites state`);
        return;
      }
      
      // Optimistic UI update
      setFavorites(prev => prev.filter(fav => Number(fav.id) !== Number(id)));
      
      // Try server first if available
      if (isServerAvailable) {
        try {
          console.log(`Removing favorite with ID ${pokemonToRemove.id} from server...`);
          const result = await removeFavorite(pokemonToRemove.id);
          console.log(`Server response for remove favorite:`, result);
        } catch (err) {
          console.error('Server error when removing favorite, falling back to localStorage:', err);
          setIsServerAvailable(false);
          
          // Remove from localStorage as fallback
          removeFavoriteFromStorage(id);
        }
      } else {
        // Remove directly from localStorage if server is known to be unavailable
        console.log('Server unavailable, removing favorite from localStorage only');
        removeFavoriteFromStorage(id);
      }
    } catch (err) {
      console.error('Error removing favorite:', err);
      
      // Reload favorites to restore state
      try {
        const currentFavorites = isServerAvailable 
          ? await getFavorites() 
          : getFavoritesFromStorage();
          
        setFavorites(currentFavorites);
      } catch (reloadErr) {
        console.error('Failed to reload favorites:', reloadErr);
      }
      
      // Set error message
      setError('Failed to remove from favorites. Please try again.');
    }
  }, [favorites, isServerAvailable, isFavorite]);
  
  // Clear error message
  const clearError = useCallback(() => {
    setError(null);
  }, []);
  
  // Complete value object to provide via context
  const value = {
    favorites,
    loading,
    error,
    isFavorite,
    addToFavorites,
    removeFromFavorites,
    clearError,
    isServerAvailable
  };
  
  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
};