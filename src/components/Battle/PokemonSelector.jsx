import { useState, useEffect } from 'react';
import { Search, X, Filter, Loader2, AlertTriangle } from 'lucide-react';
import { searchPokemon, getExactPokemon, getPokemonByType } from '../../services/api';

const pokemonTypes = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 
  'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 
  'dragon', 'dark', 'steel', 'fairy'
];

const PokemonSelector = ({ pokemonList, onSelect, selectedPokemon }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filteredPokemon, setFilteredPokemon] = useState([]);
  const [visiblePokemon, setVisiblePokemon] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [showNoResults, setShowNoResults] = useState(false);
  
  // Set initial visible Pokemon from the provided list
  useEffect(() => {
    if (pokemonList && pokemonList.length > 0) {
      setFilteredPokemon(pokemonList);
      setVisiblePokemon(pokemonList.slice(0, 20));
    }
  }, [pokemonList]);
  
  // Direct API search when user submits a search
  const handleDirectSearch = async () => {
    if (!searchTerm.trim() && !typeFilter) {
      // Reset to initial list if no search term or filter
      setFilteredPokemon(pokemonList);
      setVisiblePokemon(pokemonList.slice(0, 20));
      setShowNoResults(false);
      return;
    }
    
    try {
      setIsSearching(true);
      setSearchError(null);
      setShowNoResults(false);
      
      if (searchTerm && !typeFilter) {
        // Try exact match first (for ID or precise name)
        const exactMatch = await getExactPokemon(searchTerm.trim());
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
  
  // Load more Pokemon when scrolling to bottom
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
          // If no type and no search term, reset to default list
          setFilteredPokemon(pokemonList);
          setVisiblePokemon(pokemonList.slice(0, 20));
        }
      } catch (err) {
        console.error('Type filter failed:', err);
        setSearchError('Error filtering by type. Please try again.');
      } finally {
        setIsSearching(false);
      }
    }
  };
  
  const clearSearch = () => {
    setSearchTerm('');
    if (!typeFilter) {
      // Only reset results if there's no type filter active
      setFilteredPokemon(pokemonList);
      setVisiblePokemon(pokemonList.slice(0, 20));
    } else {
      // If type filter is active, keep those results
      handleDirectSearch();
    }
    setSearchError(null);
  };
  
  const clearFilter = () => {
    setTypeFilter('');
    if (!searchTerm) {
      // Only reset results if there's no search term
      setFilteredPokemon(pokemonList);
      setVisiblePokemon(pokemonList.slice(0, 20));
    } else {
      // If search term is active, search with just that term
      handleDirectSearch();
    }
  };
  
  const clearAll = () => {
    setSearchTerm('');
    setTypeFilter('');
    setFilteredPokemon(pokemonList);
    setVisiblePokemon(pokemonList.slice(0, 20));
    setSearchError(null);
    setShowNoResults(false);
  };
  
  const handlePokemonSelect = (pokemon, index) => {
    setSelectedIndex(index);
    onSelect(pokemon);
  };
  
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleDirectSearch();
    }
  };
  
  return (
    <div className="pokemon-selector">
      <form onSubmit={(e) => { e.preventDefault(); handleDirectSearch(); }} className="search-controls mb-4 flex flex-col md:flex-row gap-4">
        {/* Search box */}
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} color="var(--color-secondary)" />
          </div>
          
          <input
            type="text"
            placeholder="Search Pokémon by name or ID..."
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
      
      {/* Loading state */}
      {isSearching && (
        <div className="text-center py-2">
          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-2 text-sm">Searching for Pokémon...</p>
        </div>
      )}
      
      {/* Search error message */}
      {searchError && (
        <div className="text-primary text-sm mb-2 px-2 flex items-start">
          <AlertTriangle size={16} className="mr-1 flex-shrink-0 mt-0.5" />
          <span>{searchError}</span>
        </div>
      )}
      
      <div 
        className="pokemon-list-grid max-h-[60vh] overflow-y-auto cyberpunk-border p-2"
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
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {visiblePokemon.map((pokemon, index) => (
              <button
                key={pokemon.id}
                className={`pokemon-select-card p-2 text-center border rounded hover:border-primary transition-colors ${
                  (selectedPokemon && selectedPokemon.id === pokemon.id) ? 'cyberpunk-border' : 'border-secondary'
                }`}
                onClick={() => handlePokemonSelect(pokemon, index)}
              >
                <img 
                  src={pokemon.sprites.front_default} 
                  alt={pokemon.name}
                  className="w-20 h-20 mx-auto"
                />
                <p className="capitalize text-sm mt-1">{pokemon.name}</p>
                <p className="text-xs text-secondary">#{pokemon.id}</p>
                
                <div className="flex justify-center gap-1 mt-1">
                  {pokemon.types.map(type => (
                    <span 
                      key={type.type.name} 
                      className={`type-${type.type.name} px-1 py-0.5 rounded text-[10px] uppercase`}
                    >
                      {type.type.name}
                    </span>
                  ))}
                </div>
                
                <div className="mt-2 text-xs flex justify-between">
                  <span>HP: {pokemon.stats.find(stat => stat.stat.name === 'hp').base_stat}</span>
                  <span>Atk: {pokemon.stats.find(stat => stat.stat.name === 'attack').base_stat}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PokemonSelector;