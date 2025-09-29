import { useEffect } from 'react';
import { usePokemon } from '../../contexts/PokemonContext';
import PokemonCard from './PokemonCard';
import SearchFilter from './SearchFilter';
import Pagination from './Pagination';
import { Loader2, AlertTriangle, RefreshCw, Filter } from 'lucide-react';

const PokedexList = () => {
  const { 
    pokemonList, 
    filteredPokemonList, 
    loading, 
    searching,
    error, 
    currentPage, 
    totalPages, 
    searchTerm, 
    typeFilter,
    clearSearch,
    setPage 
  } = usePokemon();
  
  // Scroll to top when page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);
  
  const handlePageChange = (page) => {
    setPage(page);
  };
  
  const handleClearFilters = () => {
    clearSearch();
  };
  
  const isSearching = searchTerm || typeFilter;
  const isSearchingWithResults = isSearching && filteredPokemonList.length > 0;
  
  // Always show pagination when we have multiple pages, even with filters
  const showPagination = totalPages > 1;
  
  const renderContent = () => {
    // Show loading state
    if (loading || searching) {
      return (
        <div className="flex justify-center items-center py-12">
          <Loader2 size={48} className="animate-spin text-secondary" />
          <span className="ml-4 text-xl cyberpunk-glow">
            {searching ? 'Searching for Pokémon...' : 'Loading Pokémon data...'}
          </span>
        </div>
      );
    }
    
    // Show error state
    if (error) {
      return (
        <div className="py-8 text-center">
          <div className="flex justify-center items-center mb-4">
            <AlertTriangle size={32} className="text-primary" />
          </div>
          <p className="text-primary text-xl">{error}</p>
          <button 
            className="mt-4 pixel-btn flex items-center"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={16} className="mr-2" />
            Try Again
          </button>
        </div>
      );
    }
    
    // Show empty results
    if (filteredPokemonList.length === 0) {
      return (
        <div className="py-8 text-center">
          <p className="text-xl">No Pokémon found matching your search criteria.</p>
          <button 
            className="mt-4 pixel-btn flex items-center"
            onClick={handleClearFilters}
          >
            <Filter size={16} className="mr-2" />
            Clear Filters
          </button>
        </div>
      );
    }
    
    // Show results grid
    return (
      <>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredPokemonList.map(pokemon => (
            <PokemonCard key={pokemon.id} pokemon={pokemon} />
          ))}
        </div>
        
        {showPagination && (
          <Pagination 
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        )}
      </>
    );
  };
  
  return (
    <div className="pokedex-container">
      <div className="mb-8 text-center">
        <h2 className="text-3xl cyberpunk-glow">CYBER-POKÉDEX</h2>
        <p className="mt-2">Discover and explore Pokémon in our cyberpunk universe</p>
      </div>
      
      <SearchFilter />
      
      {/* Search status indicator */}
      {isSearching && !loading && !searching && (
        <div className="mb-4 flex justify-between items-center p-2 border border-secondary rounded bg-dark bg-opacity-50">
          <div className="text-sm">
            {isSearchingWithResults ? (
              <p>Found <span className="cyberpunk-glow">{filteredPokemonList.length}</span> Pokémon matching your search</p>
            ) : (
              <p>No Pokémon found matching "{searchTerm}" {typeFilter ? `with type "${typeFilter}"` : ''}</p>
            )}
          </div>
          
          <button 
            className="flex items-center gap-1 text-sm text-secondary hover:text-primary px-2 py-1 border border-secondary rounded"
            onClick={handleClearFilters}
          >
            <Filter size={16} />
            Clear filters
          </button>
        </div>
      )}
      
      {renderContent()}
    </div>
  );
};

export default PokedexList;