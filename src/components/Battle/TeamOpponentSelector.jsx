import { useState, useEffect } from 'react';
import { Search, X, Filter, Loader2, AlertTriangle, RefreshCw, Plus, CheckCircle } from 'lucide-react';
import { searchPokemon, getExactPokemon, getPokemonByType } from '../../services/api';

const pokemonTypes = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 
  'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 
  'dragon', 'dark', 'steel', 'fairy'
];

const TeamOpponentSelector = ({ 
  pokemonList, 
  onAddPokemon, 
  onRemovePokemon, 
  selectedTeam, 
  maxSelections = 6,
  onRandomize
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filteredPokemon, setFilteredPokemon] = useState([]);
  const [visiblePokemon, setVisiblePokemon] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [searchError, setSearchError] = useState(null);
  
  // Set initial visible Pokemon from the provided list
  useEffect(() => {
    if (pokemonList && pokemonList.length > 0) {
      // Start with a random subset of Pokémon to make selection interesting
      const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
      setFilteredPokemon(randomizedList);
      setVisiblePokemon(randomizedList);
    }
  }, [pokemonList]);
  
  // Direct API search when user submits a search
  const handleDirectSearch = async () => {
    if (!searchTerm.trim() && !typeFilter) {
      // Reset to a random list if no search term or filter
      const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
      setFilteredPokemon(randomizedList);
      setVisiblePokemon(randomizedList);
      return;
    }
    
    try {
      setIsSearching(true);
      setSearchError(null);
      
      if (searchTerm && !typeFilter) {
        // Try exact match first (for ID or precise name)
        let exactMatch = null;
        try {
          exactMatch = await getExactPokemon(searchTerm.trim());
        } catch (err) {
          console.log('No exact match found, will try partial search');
        }
        
        if (exactMatch) {
          setFilteredPokemon([exactMatch]);
          setVisiblePokemon([exactMatch]);
          setIsSearching(false);
          return;
        }
      }
      
      // Search by term and/or type
      const searchResults = await searchPokemon(searchTerm, typeFilter, 50);
      
      if (searchResults.length === 0) {
        setSearchError('No Pokémon found matching your criteria.');
      }
      
      setFilteredPokemon(searchResults);
      setVisiblePokemon(searchResults.slice(0, 20));
    } catch (err) {
      console.error('Search failed:', err);
      setSearchError('Error searching for Pokémon. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };
  
  // Handle scrolling to load more results
  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    
    if (scrollTop + clientHeight >= scrollHeight - 100) {
      // Load more Pokemon
      if (visiblePokemon.length < filteredPokemon.length) {
        const nextBatch = filteredPokemon.slice(
          visiblePokemon.length,
          visiblePokemon.length + 20
        );
        setVisiblePokemon([...visiblePokemon, ...nextBatch]);
      }
    }
  };
  
  // Handle type filter selection
  const handleTypeSelect = async (type) => {
    const newType = type === typeFilter ? '' : type;
    setTypeFilter(newType);
    setIsFilterOpen(false);
    
    // If changing to a new type, perform a search with that type
    if (newType !== typeFilter) {
      try {
        setIsSearching(true);
        setSearchError(null);
        
        if (newType) {
          // Search by type only
          const typeResults = await getPokemonByType(newType);
          setFilteredPokemon(typeResults);
          setVisiblePokemon(typeResults.slice(0, 20));
        } else if (searchTerm) {
          // If we have a search term but cleared the type, search again with just the term
          handleDirectSearch();
        } else {
          // If no type and no search term, reset to random list
          const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
          setFilteredPokemon(randomizedList);
          setVisiblePokemon(randomizedList);
        }
      } catch (err) {
        console.error('Type filter failed:', err);
        setSearchError('Error filtering by type. Please try again.');
      } finally {
        setIsSearching(false);
      }
    }
  };
  
  // Handle clearing the search term
  const clearSearch = () => {
    setSearchTerm('');
    if (!typeFilter) {
      // Only reset results if there's no type filter active
      const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
      setFilteredPokemon(randomizedList);
      setVisiblePokemon(randomizedList);
    } else {
      // If type filter is active, keep those results
      handleDirectSearch();
    }
    setSearchError(null);
  };
  
  // Handle clearing the type filter
  const clearFilter = () => {
    setTypeFilter('');
    if (!searchTerm) {
      // Only reset results if there's no search term
      const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
      setFilteredPokemon(randomizedList);
      setVisiblePokemon(randomizedList);
    } else {
      // If search term is active, search with just that term
      handleDirectSearch();
    }
  };
  
  // Handle clearing all filters
  const clearAll = () => {
    setSearchTerm('');
    setTypeFilter('');
    const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
    setFilteredPokemon(randomizedList);
    setVisiblePokemon(randomizedList);
    setSearchError(null);
  };
  
  // Check if a Pokémon is already in the team
  const isPokemonInTeam = (pokemon) => {
    return selectedTeam.some(p => p.id === pokemon.id);
  };
  
  // Handle key down for search submission
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleDirectSearch();
    }
  };
  
  // Handle randomizing the opponent team
  const handleRandomizeClick = async () => {
    // Confirm replacing current team if there are already Pokémon selected
    if (selectedTeam.length > 0) {
      const shouldReplace = window.confirm('This will replace your current opponent team selection. Continue?');
      if (!shouldReplace) return;
    }
    
    // Call the provided randomize function with loading indicator
    try {
      setIsRandomizing(true);
      await onRandomize();
    } catch (error) {
      console.error("Error randomizing team:", error);
      setSearchError("Failed to randomize team. Please try again.");
    } finally {
      setIsRandomizing(false);
    }
  };
  
  // Handle adding a Pokémon to the team
  const handleAddPokemon = (pokemon) => {
    if (isPokemonInTeam(pokemon)) {
      setSearchError("This Pokémon is already in the team");
      return;
    }
    
    if (selectedTeam.length >= maxSelections) {
      setSearchError(`Team is already full (maximum ${maxSelections} Pokémon)`);
      return;
    }
    
    console.log("Adding Pokémon to opponent team:", pokemon);
    onAddPokemon(pokemon);
    setSearchError(null);
  };
  
  return (
    <div className="team-opponent-selector">
      <form onSubmit={(e) => { e.preventDefault(); handleDirectSearch(); }} className="search-controls mb-4 flex gap-2">
        {/* Search box */}
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} color="var(--color-secondary)" />
          </div>
          
          <input
            type="text"
            placeholder="Search for opponent Pokémon..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="w-full pl-10 pr-16 py-2 bg-transparent border-2 border-secondary rounded cyberpunk-border focus:outline-none focus:border-primary transition-colors"
          />
          
          {searchTerm && (
            <button 
              type="button"
              className="absolute inset-y-0 right-10 pr-3 flex items-center"
              onClick={clearSearch}
            >
              <X size={18} />
            </button>
          )}
          
          <button 
            type="submit"
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
            disabled={isSearching}
          >
            {isSearching ? 
              <Loader2 size={18} className="animate-spin" /> : 
              <Search size={18} color="var(--color-accent)" />
            }
          </button>
        </div>
        
        {/* Filter dropdown */}
        <div className="relative">
          <button 
            type="button"
            className="h-full aspect-square flex items-center justify-center px-2 border-2 border-secondary rounded hover:border-primary transition-colors"
            onClick={() => setIsFilterOpen(!isFilterOpen)}
          >
            <Filter size={18} />
          </button>
          
          {isFilterOpen && (
            <div className="absolute z-10 right-0 mt-2 p-4 bg-dark border-2 border-secondary rounded cyberpunk-border">
              <div className="text-sm mb-2 flex justify-between items-center">
                <span>Filter by Type:</span>
                {typeFilter && (
                  <button onClick={clearFilter} className="text-secondary hover:text-primary">
                    <X size={16} />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {pokemonTypes.map(type => (
                  <button
                    type="button"
                    key={type}
                    className={`type-${type} px-2 py-1 rounded text-center capitalize text-xs ${
                      typeFilter === type ? 'border-2 border-primary' : ''
                    }`}
                    onClick={() => handleTypeSelect(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </form>
      
      {/* Loading state */}
      {isSearching && (
        <div className="text-center py-2 bg-dark bg-opacity-40 rounded-lg mb-3">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-2 text-sm">Searching for Pokémon...</p>
        </div>
      )}
      
      {/* Search error message */}
      {searchError && (
        <div className="text-primary text-sm mb-3 px-3 py-2 bg-primary bg-opacity-10 border border-primary rounded-lg flex items-start">
          <AlertTriangle size={16} className="mr-1 flex-shrink-0 mt-0.5" />
          <span>{searchError}</span>
        </div>
      )}
      
      {/* Pokémon selection grid */}
      <div 
        className="pokemon-grid max-h-[35vh] overflow-y-auto cyberpunk-border p-3 rounded-lg"
        onScroll={handleScroll}
      >
        {visiblePokemon.length === 0 ? (
          <div className="text-center py-6">
            <p>No Pokémon found matching your criteria.</p>
            <button 
              className="mt-4 pixel-btn"
              onClick={clearAll}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {visiblePokemon.map((pokemon, index) => {
              const isInTeam = isPokemonInTeam(pokemon);
              const isDisabled = isInTeam || selectedTeam.length >= maxSelections;
              
              return (
                <button
                  key={pokemon.id}
                  className={`pokemon-select-card p-3 text-center border rounded transition-colors ${
                    isInTeam ? 'border-primary bg-primary bg-opacity-10' : 
                    isDisabled ? 'border-gray-600 opacity-50 cursor-not-allowed' : 
                    'border-secondary hover:border-primary'
                  }`}
                  onClick={() => !isDisabled && handleAddPokemon(pokemon)}
                  disabled={isDisabled}
                >
                  <div className="relative">
                    <img 
                      src={pokemon.sprites?.front_default || pokemon.sprite} 
                      alt={pokemon.name}
                      className="w-16 h-16 mx-auto"
                    />
                    {isInTeam && (
                      <div className="absolute top-0 right-0">
                        <CheckCircle size={16} className="text-primary" />
                      </div>
                    )}
                  </div>
                  <p className="capitalize text-xs mt-1">{pokemon.name}</p>
                  <div className="flex justify-center gap-1 mt-1">
                    {pokemon.types && pokemon.types.map(type => {
                      const typeName = type.type ? type.type.name : (type.name || 'normal');
                      return (
                        <span 
                          key={typeName} 
                          className={`type-${typeName} px-1 py-0.5 rounded text-[10px] uppercase`}
                        >
                          {typeName}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      
      {/* Team is full message */}
      {selectedTeam.length >= maxSelections && (
        <div className="mt-3 text-center text-xs text-primary bg-primary bg-opacity-10 p-2 rounded-lg">
          <p>Team is full! ({maxSelections}/{maxSelections})</p>
          <p>Remove a Pokémon above to add a different one.</p>
        </div>
      )}
    </div>
  );
};

export default TeamOpponentSelector;