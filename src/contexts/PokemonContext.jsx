import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { getPokemonList, getPokemonDetails, getFilteredPokemonList } from '../services/api';

const PokemonContext = createContext();

export const usePokemon = () => {
  const context = useContext(PokemonContext);
  if (!context) {
    throw new Error('usePokemon must be used within a PokemonProvider');
  }
  return context;
};

export const PokemonProvider = ({ children }) => {
  const [pokemonList, setPokemonList] = useState([]);
  const [filteredPokemonList, setFilteredPokemonList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [pokemonCache, setPokemonCache] = useState({});
  const [totalPokemonCount, setTotalPokemonCount] = useState(0);
  
  const ITEMS_PER_PAGE = 20;
  
  // Load pokemon list for current page - with or without filters
  useEffect(() => {
    const fetchPokemon = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Determine if we're using filters
        const isFiltering = searchTerm || typeFilter;
        
        if (isFiltering) {
          setSearching(true);
          
          // Use our enhanced function for filtered pagination
          const data = await getFilteredPokemonList(searchTerm, typeFilter, currentPage, ITEMS_PER_PAGE);
          
          // Update pagination information
          setTotalPokemonCount(data.count);
          setTotalPages(Math.ceil(data.count / ITEMS_PER_PAGE));
          
          // Update the filtered list
          setFilteredPokemonList(data.results);
        } else {
          // Get the total count first if we don't have it
          if (totalPokemonCount === 0) {
            const initialData = await getPokemonList(1, 0);
            setTotalPokemonCount(initialData.count);
            setTotalPages(Math.ceil(initialData.count / ITEMS_PER_PAGE));
          }
          
          // Continue fetching the page data
          const offset = (currentPage - 1) * ITEMS_PER_PAGE;
          const data = await getPokemonList(ITEMS_PER_PAGE, offset);
          
          // Fetch detailed data for each pokemon
          const detailedPokemon = await Promise.all(
            data.results.map(async (pokemon) => {
              try {
                return await getPokemonDetails(pokemon.name);
              } catch (error) {
                console.error(`Error fetching details for ${pokemon.name}:`, error);
                return null;
              }
            })
          );
          
          // Filter out any null results from failed fetches
          const validPokemon = detailedPokemon.filter(p => p !== null);
          
          setPokemonList(validPokemon);
          setFilteredPokemonList(validPokemon);
        }
      } catch (err) {
        console.error('Error fetching Pokemon:', err);
        setError('Failed to load Pokémon data. Please try again later.');
      } finally {
        setLoading(false);
        setSearching(false);
      }
    };
    
    fetchPokemon();
  }, [currentPage, searchTerm, typeFilter, totalPokemonCount]);
  
  // Direct API search for Pokémon (unchanged)
  const searchPokemonByNameOrId = useCallback(async (query) => {
    if (!query || query.trim() === '') return null;
    
    try {
      setSearching(true);
      
      // Try direct fetch by name/id
      const normalizedQuery = query.toLowerCase().trim();
      
      // Check cache first
      if (pokemonCache[normalizedQuery]) {
        return pokemonCache[normalizedQuery];
      }
      
      const pokemon = await getPokemonDetails(normalizedQuery);
      
      // Add to cache
      setPokemonCache(prev => ({
        ...prev,
        [normalizedQuery]: pokemon
      }));
      
      return pokemon;
    } catch (error) {
      console.error(`Error in direct search for ${query}:`, error);
      return null;
    } finally {
      setSearching(false);
    }
  }, [pokemonCache]);
  
  // Handle search term changes - reset to page 1
  const handleSearchTermChange = useCallback((term) => {
    setSearchTerm(term);
    setCurrentPage(1); // Reset to first page when search term changes
  }, []);
  
  // Handle type filter changes - reset to page 1
  const handleTypeFilterChange = useCallback((type) => {
    setTypeFilter(type);
    setCurrentPage(1); // Reset to first page when type filter changes
  }, []);
  
  // Set page - works for both filtered and unfiltered views
  const setPage = (page) => {
    setCurrentPage(page);
  };
  
  const nextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };
  
  const prevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };
  
  // Clear search and filters
  const clearSearch = useCallback(() => {
    setSearchTerm('');
    setTypeFilter('');
    setCurrentPage(1); // Reset to first page
  }, []);
  
  const value = {
    pokemonList,
    filteredPokemonList,
    loading,
    searching,
    error,
    currentPage,
    totalPages,
    searchTerm,
    typeFilter,
    setSearchTerm: handleSearchTermChange,
    setTypeFilter: handleTypeFilterChange,
    clearSearch,
    setPage,
    nextPage,
    prevPage,
    getPokemon: searchPokemonByNameOrId,
    performSearch: (term, type) => {
      handleSearchTermChange(term);
      handleTypeFilterChange(type);
    }
  };
  
  return (
    <PokemonContext.Provider value={value}>
      {children}
    </PokemonContext.Provider>
  );
};