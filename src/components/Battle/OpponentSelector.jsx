import { useState, useEffect } from 'react';
import { Search, X, Filter, Loader2, AlertTriangle, RefreshCw } from 'lucide-react';
import { searchPokemon, getExactPokemon, getPokemonByType } from '../../services/api';

const pokemonTypes = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 
  'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 
  'dragon', 'dark', 'steel', 'fairy'
];

const OpponentSelector = ({ pokemonList, onSelect, selectedPokemon }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filteredPokemon, setFilteredPokemon] = useState([]);
  const [visiblePokemon, setVisiblePokemon] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [showNoResults, setShowNoResults] = useState(false);
  
  // Set initial visible Pokemon from the provided list
  useEffect(() => {
    if (pokemonList && pokemonList.length > 0) {
      // Start with a random subset for better variety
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
      setShowNoResults(false);
      return;
    }
    
    try {
      setIsSearching(true);
      setSearchError(null);
      setShowNoResults(false);
      
      if (searchTerm && !typeFilter) {
        // Try exact match first (for ID or precise name)
        try {
          const exactMatch = await getExactPokemon(searchTerm.trim());
          if (exactMatch) {
            setFilteredPokemon([exactMatch]);
            setVisiblePokemon([exactMatch]);
            setIsSearching(false);
            return;
          }
        } catch (err) {
          console.log("No exact match found, trying partial search");
        }
      }
      
      // Search by term and/or type
      const searchResults = await searchPokemon(searchTerm, typeFilter, 50);
      
      if (searchResults.length === 0) {
        setShowNoResults(true);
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
  
  // Clear search term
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
  
  // Clear type filter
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
  
  // Clear all filters
  const clearAll = () => {
    setSearchTerm('');
    setTypeFilter('');
    const randomizedList = [...pokemonList].sort(() => Math.random() - 0.5).slice(0, 20);
    setFilteredPokemon(randomizedList);
    setVisiblePokemon(randomizedList);
    setSearchError(null);
    setShowNoResults(false);
  };
  
  // Handle Pokemon selection
  const handlePokemonSelect = (pokemon) => {
    console.log("Selected opponent:", pokemon);
    onSelect(pokemon);
  };
  
  // Handle search key down
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleDirectSearch();
    }
  };
  
  return (
    <div className="opponent-selector">
      <form onSubmit={(e) => { e.preventDefault(); handleDirectSearch(); }} className="search-controls mb-4 flex flex-col sm:flex-row gap-2">
        {/* Search box */}
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} color="var(--color-secondary)" />
          </div>
          
          <input
            type="text"
            placeholder="Search opponent by name or ID..."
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
            className={`flex items-center gap-2 px-4 py-2 ${typeFilter ? 'cyberpunk-border' : 'pixel-btn'}`}
            onClick={() => setIsFilterOpen(!isFilterOpen)}
          >
            <Filter size={18} />
            <span>
              {typeFilter ? `Type: ${typeFilter}` : 'Filter by Type'}
            </span>
            {typeFilter && (
              <X 
                size={16} 
                onClick={(e) => {
                  e.stopPropagation();
                  clearFilter();
                }}
              />
            )}
          </button>
          
          {isFilterOpen && (
            <div className="absolute z-10 mt-2 p-4 bg-dark border-2 border-secondary rounded cyberpunk-border">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {pokemonTypes.map(type => (
                  <button
                    type="button"
                    key={type}
                    className={`type-${type} px-3 py-1 rounded text-center capitalize ${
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
      
      {/* Currently selected opponent display */}
      {selectedPokemon && (
        <div className="selected-opponent mb-4 p-3 border-2 border-secondary rounded-lg bg-dark bg-opacity-40">
          <h4 className="text-lg mb-2 text-center">Selected Opponent</h4>
          <div className="flex items-center justify-center gap-4">
            <div className="pokemon-image w-20 h-20">
              <img 
                src={selectedPokemon.sprites?.front_default} 
                alt={selectedPokemon.name}
                className="w-full h-full"
              />
            </div>
            <div className="pokemon-details">
              <p className="capitalize text-lg">{selectedPokemon.name}</p>
              <div className="flex gap-1 mt-1">
                {selectedPokemon.types?.map(type => (
                  <span 
                    key={type.type?.name} 
                    className={`type-${type.type?.name} px-2 py-0.5 rounded text-xs uppercase`}
                  >
                    {type.type?.name}
                  </span>
                ))}
              </div>
            </div>
            <button 
              className="ml-4 p-2 text-primary hover:text-red-500 transition-colors"
              onClick={() => onSelect(null)}
              title="Clear selection"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}
      
      {/* Loading state */}
      {isSearching && (
        <div className="text-center py-4 bg-dark bg-opacity-40 rounded mb-4">
          <Loader2 size={24} className="animate-spin mx-auto mb-2" />
          <p className="text-sm">Searching for Pokémon...</p>
        </div>
      )}
      
      {/* Search error message */}
      {searchError && (
        <div className="text-primary text-sm mb-4 p-3 rounded border border-primary flex items-start">
          <AlertTriangle size={16} className="mr-2 flex-shrink-0 mt-0.5" />
          <span>{searchError}</span>
        </div>
      )}
      
      {/* Pokemon selection grid */}
      <div 
        className="pokemon-grid max-h-[40vh] overflow-y-auto cyberpunk-border p-4 rounded-lg"
        onScroll={handleScroll}
      >
        {visiblePokemon.length === 0 || showNoResults ? (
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
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {visiblePokemon.map((pokemon, index) => (
              <button
                key={pokemon.id}
                className={`pokemon-select-card p-3 text-center border rounded-lg hover:border-primary transition-colors ${
                  selectedPokemon && selectedPokemon.id === pokemon.id 
                    ? 'cyberpunk-border bg-primary bg-opacity-10' 
                    : 'border-secondary'
                }`}
                onClick={() => handlePokemonSelect(pokemon)}
              >
                <img 
                  src={pokemon.sprites?.front_default} 
                  alt={pokemon.name}
                  className="w-20 h-20 mx-auto"
                />
                <p className="capitalize text-sm mt-1">{pokemon.name}</p>
                <p className="text-xs text-secondary">#{pokemon.id}</p>
                
                <div className="flex justify-center gap-1 mt-1">
                  {pokemon.types.map(type => (
                    <span 
                      key={type.type?.name} 
                      className={`type-${type.type?.name} px-1 py-0.5 rounded text-[10px] uppercase`}
                    >
                      {type.type?.name}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OpponentSelector;