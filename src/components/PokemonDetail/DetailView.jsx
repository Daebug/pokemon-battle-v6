import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Heart, ChevronLeft, ChevronRight, Plus, Zap, X, Loader2, AlertTriangle, AlertCircle } from 'lucide-react';
import { usePokemon } from '../../contexts/PokemonContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useTeams } from '../../contexts/TeamsContext';
import Stats from './Stats';
import Skills from './Skills';
import Evolution from './Evolution';

const DetailView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { getPokemon } = usePokemon();
    const { 
      isFavorite, 
      addToFavorites, 
      removeFromFavorites, 
      isServerAvailable = true,
      error: favoritesError,
      clearError: clearFavoritesError 
    } = useFavorites();
    const { teams, updateTeamById } = useTeams();
    
    const [pokemon, setPokemon] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('stats');
    const [isShiny, setIsShiny] = useState(false);
    const [showTeamModal, setShowTeamModal] = useState(false);
    const [selectedTeam, setSelectedTeam] = useState(null);
    const [favoriteActionInProgress, setFavoriteActionInProgress] = useState(false);

    // Combine errors
    const combinedError = error || favoritesError;
  
    // Clear errors
    const clearError = () => {
      setError(null);
      if (clearFavoritesError) clearFavoritesError();
    };

    // Fetch Pokemon details
    useEffect(() => {
      const fetchData = async () => {
        try {
          setLoading(true);
          setError(null);
          
          const data = await getPokemon(id);
          setPokemon(data);
        } catch (err) {
          console.error(`Error fetching Pokemon ${id}:`, err);
          setError('Failed to load Pokémon data');
        } finally {
          setLoading(false);
        }
      };
      
      fetchData();
    }, [id, getPokemon]);
  
    // Navigate to previous/next Pokemon
    const navigateToPokemon = (newId) => {
      // Ensure new ID is within valid range (1-898 for main series Pokémon)
      if (newId > 0 && newId <= 898) {
        navigate(`/pokemon/${newId}`);
      }
    };
  
    // Toggle favorite status
    const handleFavoriteToggle = async () => {
      if (!pokemon || favoriteActionInProgress) return;
      
      setFavoriteActionInProgress(true);
      try {
        if (isFavorite(pokemon.id)) {
          await removeFromFavorites(pokemon.id);
        } else {
          await addToFavorites(pokemon);
        }
      } catch (error) {
        console.error("Error toggling favorite status:", error);
      } finally {
        setFavoriteActionInProgress(false);
      }
    };

    // Open team selection modal
    const openTeamModal = () => {
      setShowTeamModal(true);
    };
  
    // Add to selected team
    const addToTeam = async (teamId) => {
      // Find the selected team
      const team = teams.find(t => t.id === teamId);
      
      if (!team) return;
      
      // Check if team already has this Pokemon
      const hasPokemon = team.pokemon.some(p => p.id === pokemon.id);
      
      if (hasPokemon) {
        alert(`${pokemon.name} is already in this team!`);
        setShowTeamModal(false);
        return;
      }
      
      // Check if team is at max capacity (6 Pokémon)
      if (team.pokemon.length >= 6) {
        alert('Team is already full (maximum 6 Pokémon)');
        setShowTeamModal(false);
        return;
      }
      
      // Add Pokemon to team
      const updatedTeam = {
        ...team,
        pokemon: [...team.pokemon, {
          id: pokemon.id,
          name: pokemon.name,
          sprite: pokemon.sprites.front_default,
          types: pokemon.types
        }]
      };
      
      // Save updated team
      try {
        await updateTeamById(team.id, updatedTeam);
        setShowTeamModal(false);
        // Show success message
        alert(`${pokemon.name} was added to ${team.name}!`);
      } catch (error) {
        console.error("Error adding Pokémon to team:", error);
        alert("Failed to add Pokémon to team. Please try again.");
      }
    };
  
    const closeTeamModal = () => {
      setShowTeamModal(false);
      setSelectedTeam(null);
    };
  
    if (loading) {
      return (
        <div className="p-8 text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4">Loading Pokémon data...</p>
        </div>
      );
    }
  
    if (error || !pokemon) {
      return (
        <div className="p-8 text-center">
          <p className="text-primary text-xl">{error || 'Pokémon not found'}</p>
          <Link to="/" className="mt-4 inline-block pixel-btn">
            Return to Pokédex
          </Link>
        </div>
      );
    }
  
    return (
      <div className="pokemon-detail-container max-w-4xl mx-auto px-2 sm:px-4">
        {/* Status Messages - Only show one instance */}
        {(!isServerAvailable || combinedError) && (
          <div className="mb-4 bg-dark bg-opacity-70 border border-warning p-3 rounded flex items-start">
            {!isServerAvailable && (
              <div className="flex items-center flex-1">
                <AlertCircle size={16} className="text-warning mr-2 flex-shrink-0" />
                <span>Using local data - server connection unavailable</span>
              </div>
            )}
            
            {combinedError && (
              <div className="flex items-start flex-1">
                <AlertTriangle size={16} className="text-primary mr-2 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-primary">{combinedError}</p>
                  <button 
                    className="text-xs mt-1 text-secondary underline"
                    onClick={clearError}
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Navigation - Responsive with flex layout that adjusts on small screens */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 mb-4">
          <button 
            className={`pixel-btn flex items-center w-full sm:w-auto ${pokemon.id <= 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => navigateToPokemon(pokemon.id - 1)}
            disabled={pokemon.id <= 1}
          >
            <ChevronLeft size={16} />
            <span className="ml-1">Prev</span>
          </button>
          
          <Link to="/" className="pixel-btn w-full sm:w-auto text-center">
            Back to Pokédex
          </Link>
          
          <button 
            className="pixel-btn flex items-center w-full sm:w-auto"
            onClick={() => navigateToPokemon(pokemon.id + 1)}
          >
            <span className="mr-1">Next</span>
            <ChevronRight size={16} />
          </button>
        </div>
      
        {/* Pokemon Header - Improved responsive layout */}
        <div className="pokemon-header cyberpunk-border p-4 mb-6 bg-dark bg-opacity-30">
          <div className="flex flex-col md:flex-row">
            {/* Image Side - Improved for smaller screens */}
            <div className="md:w-1/3 p-2 md:p-4 text-center mb-4 md:mb-0">
              <div className="relative inline-block">
                <img 
                  src={isShiny && pokemon.sprites.front_shiny ? pokemon.sprites.front_shiny : pokemon.sprites.front_default} 
                  alt={pokemon.name}
                  className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 mx-auto pixelated"
                />
                
                <button 
                  className={`absolute top-2 right-2 p-2 rounded-full bg-dark bg-opacity-60 ${favoriteActionInProgress ? 'opacity-50' : 'hover:bg-opacity-80'}`}
                  onClick={handleFavoriteToggle}
                  disabled={favoriteActionInProgress}
                  aria-label={isFavorite(pokemon.id) ? "Remove from favorites" : "Add to favorites"}
                >
                  {favoriteActionInProgress ? (
                    <Loader2 size={20} className="animate-spin text-secondary" />
                  ) : (
                    <Heart 
                      size={20} 
                      fill={isFavorite(pokemon.id) ? 'var(--color-primary)' : 'none'} 
                      color={isFavorite(pokemon.id) ? 'var(--color-primary)' : 'var(--color-light)'}
                      className="cyberpunk-glow"
                    />
                  )}
                </button>
              </div>
              
              <button 
                className="mt-2 px-3 py-1 border border-secondary rounded hover:border-primary transition-colors"
                onClick={() => setIsShiny(!isShiny)}
              >
                {isShiny ? 'Show Normal' : 'Show Shiny'}
              </button>
              
              <div className="flex justify-center gap-3 mt-4">
                {pokemon.types.map(type => (
                  <span 
                    key={type.type.name} 
                    className={`type-${type.type.name} px-3 py-1 rounded text-sm uppercase font-bold`}
                  >
                    {type.type.name}
                  </span>
                ))}
              </div>
            </div>
            
            {/* Info Side - Improved for all screen sizes */}
            <div className="md:w-2/3 p-2 md:p-4">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-secondary">
                <h2 className="text-xl sm:text-2xl md:text-3xl capitalize cyberpunk-glow">
                  {pokemon.name}
                </h2>
                <span className="text-lg sm:text-xl md:text-2xl font-mono">#{pokemon.id}</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-dark bg-opacity-40 p-3 rounded">
                  <h3 className="text-secondary text-sm mb-1 font-bold">Height</h3>
                  <p>{(pokemon.height / 10).toFixed(1)} m</p>
                </div>
                
                <div className="bg-dark bg-opacity-40 p-3 rounded">
                  <h3 className="text-secondary text-sm mb-1 font-bold">Weight</h3>
                  <p>{(pokemon.weight / 10).toFixed(1)} kg</p>
                </div>
                
                <div className="bg-dark bg-opacity-40 p-3 rounded">
                  <h3 className="text-secondary text-sm mb-1 font-bold">Abilities</h3>
                  <p className="capitalize text-sm">
                    {pokemon.abilities.map(a => a.ability.name.replace('-', ' ')).join(', ')}
                  </p>
                </div>
                
                <div className="bg-dark bg-opacity-40 p-3 rounded">
                  <h3 className="text-secondary text-sm mb-1 font-bold">Base Experience</h3>
                  <p>{pokemon.base_experience || 'Unknown'}</p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  className="pixel-btn flex items-center justify-center w-full sm:w-auto" 
                  onClick={openTeamModal}
                >
                  <Plus size={16} className="mr-1" />
                  Add to Team
                </button>
                
                <Link 
                  to="/battle" 
                  state={{ selectedPokemon: pokemon }} 
                  className="pixel-btn flex items-center justify-center w-full sm:w-auto"
                >
                  <Zap size={16} className="mr-1" />
                  Battle
                </Link>
              </div>
            </div>
          </div>
        </div>
      
        {/* Tabs - Mobile friendly tabs with better styling */}
        <div className="tabs border rounded-t border-secondary mb-0 flex bg-dark bg-opacity-40">
          <button 
            className={`px-4 py-3 flex-1 text-center transition-colors ${activeTab === 'stats' ? 'cyberpunk-glow bg-opacity-50 border-b-2 border-secondary' : 'hover:bg-opacity-30 hover:bg-dark'}`}
            onClick={() => setActiveTab('stats')}
          >
            Stats
          </button>
          <button 
            className={`px-4 py-3 flex-1 text-center transition-colors ${activeTab === 'moves' ? 'cyberpunk-glow bg-opacity-50 border-b-2 border-secondary' : 'hover:bg-opacity-30 hover:bg-dark'}`}
            onClick={() => setActiveTab('moves')}
          >
            Moves
          </button>
          <button 
            className={`px-4 py-3 flex-1 text-center transition-colors ${activeTab === 'evolution' ? 'cyberpunk-glow bg-opacity-50 border-b-2 border-secondary' : 'hover:bg-opacity-30 hover:bg-dark'}`}
            onClick={() => setActiveTab('evolution')}
          >
            Evolution
          </button>
        </div>
        
        {/* Tab Content - Improved styling */}
        <div className="tab-content rounded-b border border-t-0 border-secondary p-4 bg-dark bg-opacity-30 mb-6">
          {activeTab === 'stats' && <Stats stats={pokemon.stats} />}
          {activeTab === 'moves' && <Skills moves={pokemon.moves} />}
          {activeTab === 'evolution' && <Evolution pokemonId={pokemon.id} />}
        </div>
        
        {/* Team Selection Modal - Improved responsive design */}
        {showTeamModal && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
            <div className="modal-content bg-dark p-6 rounded cyberpunk-border max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-secondary">
                <h2 className="text-xl cyberpunk-glow">Add to Team</h2>
                <button
                  onClick={closeTeamModal}
                  className="text-secondary hover:text-primary p-1"
                  aria-label="Close modal"
                >
                  <X size={24} />
                </button>
              </div>
              
              {teams.length === 0 ? (
                <div className="text-center py-8">
                  <p className="mb-4">You don't have any teams yet.</p>
                  <Link to="/teams/create" className="pixel-btn" onClick={() => setShowTeamModal(false)}>
                    Create a Team
                  </Link>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <p>Select a team to add <span className="capitalize font-bold">{pokemon.name}</span>:</p>
                  </div>
                  
                  <div className="teams-list space-y-3 max-h-60 overflow-y-auto pr-1">
                    {teams.map(team => (
                      <button
                        key={team.id}
                        className={`w-full p-3 text-left flex justify-between items-center rounded border transition-colors ${
                          selectedTeam === team.id 
                            ? 'border-primary cyberpunk-glow bg-primary bg-opacity-10' 
                            : 'border-secondary hover:border-primary'
                        }`}
                        onClick={() => setSelectedTeam(team.id)}
                        disabled={team.pokemon.length >= 6}
                      >
                        <div>
                          <h4 className="font-bold">{team.name}</h4>
                          <p className="text-sm text-secondary">{team.pokemon.length}/6 Pokémon</p>
                        </div>
                        
                        {team.pokemon.length >= 6 && (
                          <span className="text-xs text-primary bg-primary bg-opacity-10 px-2 py-1 rounded">Full</span>
                        )}
                      </button>
                    ))}
                  </div>
                  
                  <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-end">
                    <button 
                      className="px-4 py-2 border border-secondary rounded hover:border-primary transition-colors order-2 sm:order-1"
                      onClick={closeTeamModal}
                    >
                      Cancel
                    </button>
                    
                    <button 
                      className={`pixel-btn order-1 sm:order-2 ${!selectedTeam ? 'opacity-50 cursor-not-allowed' : ''}`}
                      onClick={() => addToTeam(selectedTeam)}
                      disabled={!selectedTeam}
                    >
                      Add to Selected Team
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
};
export default DetailView