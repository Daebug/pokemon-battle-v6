import { useState, useEffect } from 'react';
import { Search, Filter, X, Loader2 } from 'lucide-react';
import { usePokemon } from '../../contexts/PokemonContext';

const pokemonTypes = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 
  'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 
  'dragon', 'dark', 'steel', 'fairy'
];

const SearchFilter = () => {
  const { 
    searchTerm, 
    typeFilter, 
    setSearchTerm, 
    setTypeFilter,
    searching
  } = usePokemon();
  
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);
  const [selectedType, setSelectedType] = useState(typeFilter);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  
  // Update local state when context values change (for synchronization)
  useEffect(() => {
    setLocalSearchTerm(searchTerm);
  }, [searchTerm]);
  
  useEffect(() => {
    setSelectedType(typeFilter);
  }, [typeFilter]);
  
  const handleTypeSelect = (type) => {
    const newType = type === selectedType ? '' : type;
    setSelectedType(newType);
    setTypeFilter(newType);
    setIsFilterOpen(false);
  };
  
  const clearSearch = () => {
    setLocalSearchTerm('');
    setSearchTerm('');
  };
  
  const clearFilter = () => {
    setSelectedType('');
    setTypeFilter('');
  };
  
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setSearchTerm(localSearchTerm);
  };
  
  const handleInputChange = (e) => {
    setLocalSearchTerm(e.target.value);
    
    // If search field is cleared, clear the search immediately
    if (e.target.value === '') {
      setSearchTerm('');
    }
  };
  
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearchSubmit(e);
    }
  };
  
  return (
    <div className="mb-6">
      <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-4">
        {/* Search box */}
        <div className="relative flex-grow">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} color="var(--color-secondary)" />
          </div>
          
          <input
            type="text"
            placeholder="Search Pokémon by name or ID..."
            value={localSearchTerm}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            className="w-full pl-10 pr-16 py-2 bg-transparent border-2 border-secondary rounded cyberpunk-border focus:outline-none focus:border-primary transition-colors"
          />
          
          {/* Clear button */}
          {localSearchTerm && (
            <button 
              type="button"
              className="absolute inset-y-0 right-10 flex items-center pr-2"
              onClick={clearSearch}
            >
              <X size={18} />
            </button>
          )}
          
          {/* Search button or loading indicator */}
          <button 
            type="submit"
            className="absolute inset-y-0 right-0 flex items-center pr-3"
            disabled={searching}
          >
            {searching ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Search size={18} className="text-accent" />
            )}
          </button>
        </div>
        
        {/* Filter dropdown */}
        <div className="relative">
          <button 
            type="button"
            className={`flex items-center gap-2 px-4 py-2 ${selectedType ? 'cyberpunk-border' : 'pixel-btn'}`}
            onClick={() => setIsFilterOpen(!isFilterOpen)}
          >
            <Filter size={18} />
            <span>
              {selectedType ? `Type: ${selectedType}` : 'Filter by Type'}
            </span>
            {selectedType && (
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
                      selectedType === type ? 'border-2 border-primary' : ''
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

        {/* Hidden submit button for form submission */}
        <button type="submit" className="sr-only">Search</button>
      </form>
      
      {/* Help text */}
      <div className="mt-2 text-xs text-secondary">
        <p>Search by exact name or ID for precise results, or enter partial text to browse matching Pokémon.</p>
      </div>
    </div>
  );
};

export default SearchFilter;