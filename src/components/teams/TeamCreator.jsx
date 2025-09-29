import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, Search, X, Save, ChevronLeft, Loader2, AlertTriangle } from 'lucide-react';
import { useTeams } from '../../contexts/TeamsContext';
import { usePokemon } from '../../contexts/PokemonContext';
import { searchPokemon, getExactPokemon } from '../../services/api';

const TeamCreator = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { teams, getTeamById, createNewTeam, updateTeamById } = useTeams();
  const { pokemonList } = usePokemon();
  
  const [teamName, setTeamName] = useState('');
  const [teamDescription, setTeamDescription] = useState('');
  const [teamPokemon, setTeamPokemon] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showPokemonSelector, setShowPokemonSelector] = useState(false);
  const [draggingIndex, setDraggingIndex] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);
  const [searchError, setSearchError] = useState(null);
  
  const isEditing = !!id;
  
  // Load team data if editing
  useEffect(() => {
    if (isEditing) {
      const loadTeam = async () => {
        try {
          setIsLoading(true);
          setError(null);
          
          const team = await getTeamById(id);
          
          if (!team) {
            setError('Team not found');
            return;
          }
          
          setTeamName(team.name);
          setTeamDescription(team.description || '');
          setTeamPokemon(team.pokemon || []);
        } catch (err) {
          console.error('Failed to load team:', err);
          setError('Failed to load team data');
        } finally {
          setIsLoading(false);
        }
      };
      
      loadTeam();
    }
  }, [id, isEditing, getTeamById]);
  
  // Direct API search for Pokémon
  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    
    try {
      setIsSearching(true);
      setSearchError(null);
      
      // Try exact match first
      let results = [];
      try {
        const exactMatch = await getExactPokemon(searchTerm.trim());
        if (exactMatch) {
          results = [exactMatch];
        }
      } catch (err) {
        // If exact match fails, try partial search
        console.log('Exact match failed, trying partial search');
      }
      
      // If no exact match, try partial search
      if (results.length === 0) {
        results = await searchPokemon(searchTerm, '', 10);
      }
      
      // Check if already in team
      results = results.filter(pokemon => 
        !teamPokemon.some(p => p.id === pokemon.id)
      );
      
      setSearchResults(results);
      
      if (results.length === 0) {
        if (teamPokemon.some(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toString() === searchTerm)) {
          setSearchError('This Pokémon is already in your team!');
        } else {
          setSearchError('No Pokémon found matching your search');
        }
      }
    } catch (err) {
      console.error('Search failed:', err);
      setSearchError('Error searching for Pokémon. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };
  
  // Handle search input change
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    // Clear results if search is emptied
    if (!e.target.value.trim()) {
      setSearchResults([]);
      setSearchError(null);
    }
  };
  
  // Handle search submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    handleSearch();
  };
  
  // Handle keyboard-based search
  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };
  
  // Save team
  const handleSaveTeam = async () => {
    if (!teamName.trim()) {
      alert('Please enter a team name');
      return;
    }
    
    if (teamPokemon.length === 0) {
      alert('Please add at least one Pokémon to your team');
      return;
    }
    
    try {
      setIsLoading(true);
      
      const teamData = {
        name: teamName,
        description: teamDescription,
        pokemon: teamPokemon
      };
      
      if (isEditing) {
        await updateTeamById(id, teamData);
      } else {
        await createNewTeam(teamData);
      }
      
      navigate('/teams');
    } catch (err) {
      console.error('Failed to save team:', err);
      alert('Failed to save team. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  // Add Pokémon to team
  const handleAddPokemon = async (pokemon) => {
    if (teamPokemon.length >= 6) {
      alert('Team is already full (maximum 6 Pokémon)');
      return;
    }
    
    // Check if already in team
    if (teamPokemon.some(p => p.id === pokemon.id)) {
      alert(`${pokemon.name} is already in this team!`);
      return;
    }
    
    const simplifiedPokemon = {
      id: pokemon.id,
      name: pokemon.name,
      sprite: pokemon.sprites.front_default,
      types: pokemon.types
    };
    
    setTeamPokemon([...teamPokemon, simplifiedPokemon]);
    setSearchTerm('');
    setSearchResults([]);
    setShowPokemonSelector(false);
  };
  
  // Remove Pokémon from team
  const handleRemovePokemon = (index) => {
    const newTeam = [...teamPokemon];
    newTeam.splice(index, 1);
    setTeamPokemon(newTeam);
  };
  
  // Handle drag start
  const handleDragStart = (index) => {
    setDraggingIndex(index);
  };
  
  // Handle drag over
  const handleDragOver = (e, index) => {
    e.preventDefault();
    
    if (draggingIndex === null || draggingIndex === index) return;
    
    // Reorder the team
    const newTeam = [...teamPokemon];
    const draggedPokemon = newTeam[draggingIndex];
    
    newTeam.splice(draggingIndex, 1);
    newTeam.splice(index, 0, draggedPokemon);
    
    setTeamPokemon(newTeam);
    setDraggingIndex(index);
  };
  
  // Handle drag end
  const handleDragEnd = () => {
    setDraggingIndex(null);
  };
  
  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
        <p className="mt-4">Loading team data...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="flex justify-center items-center mb-4">
          <AlertTriangle size={32} className="text-primary" />
        </div>
        <p className="text-primary text-xl">{error}</p>
        <Link to="/teams" className="mt-4 inline-block pixel-btn">
          Return to Teams
        </Link>
      </div>
    );
  }
  
  return (
    <div className="team-creator">
      <div className="mb-6 flex items-center">
        <Link to="/teams" className="mr-4">
          <ChevronLeft size={20} />
        </Link>
        <h2 className="text-2xl cyberpunk-glow">
          {isEditing ? 'Edit Team' : 'Create New Team'}
        </h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Team Details Form */}
        <div className="cyberpunk-border p-4">
          <h3 className="text-xl mb-4">Team Details</h3>
          
          <div className="mb-4">
            <label className="block mb-2">Team Name*</label>
            <input 
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Enter team name"
              className="w-full p-2 bg-transparent border-2 border-secondary rounded focus:outline-none focus:border-primary"
              maxLength={30}
              required
            />
          </div>
          
          <div className="mb-4">
            <label className="block mb-2">Description (Optional)</label>
            <textarea 
              value={teamDescription}
              onChange={(e) => setTeamDescription(e.target.value)}
              placeholder="Enter team description"
              className="w-full p-2 bg-transparent border-2 border-secondary rounded focus:outline-none focus:border-primary resize-none"
              rows={3}
              maxLength={100}
            />
          </div>
          
          <div className="text-right">
            <button 
              className="pixel-btn flex items-center ml-auto"
              onClick={handleSaveTeam}
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-light border-r-transparent align-[-0.125em] mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} className="mr-1" />
                  Save Team
                </>
              )}
            </button>
          </div>
        </div>
        
        {/* Team Members */}
        <div className="cyberpunk-border p-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl">Team Members ({teamPokemon.length}/6)</h3>
            
            <button 
              className="pixel-btn flex items-center"
              onClick={() => setShowPokemonSelector(!showPokemonSelector)}
              disabled={teamPokemon.length >= 6}
            >
              <Plus size={16} className="mr-1" />
              Add Pokémon
            </button>
          </div>
          
          {/* Pokémon Search Dropdown */}
          {showPokemonSelector && (
            <div className="mb-4">
              <form onSubmit={handleSearchSubmit} className="relative mb-2">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search size={18} color="var(--color-secondary)" />
                </div>
                
                <input
                  type="text"
                  placeholder="Search Pokémon by name or ID..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                  onKeyDown={handleSearchKeyDown}
                  className="w-full pl-10 pr-16 py-2 bg-transparent border-2 border-secondary rounded focus:outline-none focus:border-primary"
                />
                
                {searchTerm && (
                  <button 
                    type="button"
                    className="absolute inset-y-0 right-10 pr-3 flex items-center"
                    onClick={() => {
                      setSearchTerm('');
                      setSearchResults([]);
                      setSearchError(null);
                    }}
                  >
                    <X size={18} />
                  </button>
                )}
                
                <button 
                  type="submit"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  disabled={isSearching || !searchTerm.trim()}
                >
                  {isSearching ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Search size={18} className="text-accent" />
                  )}
                </button>
              </form>
              
              {/* Search indicator */}
              {isSearching && (
                <div className="text-center py-2">
                  <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
                  <p className="text-sm ml-2 inline-block">Searching...</p>
                </div>
              )}
              
              {/* Search error */}
              {searchError && (
                <div className="text-primary text-sm mb-2 px-2 flex items-start">
                  <AlertTriangle size={16} className="mr-1 flex-shrink-0 mt-0.5" />
                  <span>{searchError}</span>
                </div>
              )}
              
              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="mt-2 max-h-60 overflow-y-auto border-2 border-secondary rounded p-2">
                  {searchResults.map(pokemon => (
                    <button
                      key={pokemon.id}
                      className="w-full text-left p-2 flex items-center hover:bg-opacity-20 hover:bg-secondary rounded"
                      onClick={() => handleAddPokemon(pokemon)}
                    >
                      <img 
                        src={pokemon.sprites.front_default} 
                        alt={pokemon.name}
                        className="w-10 h-10 mr-2"
                      />
                      <div>
                        <p className="capitalize">#{pokemon.id} {pokemon.name}</p>
                        <div className="flex gap-1 mt-1">
                          {pokemon.types.map(type => (
                            <span 
                              key={type.type.name} 
                              className={`type-${type.type.name} px-1 py-0.5 rounded text-[10px] uppercase`}
                            >
                              {type.type.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {searchTerm && searchResults.length === 0 && !isSearching && !searchError && (
                <div className="mt-2 p-2 text-center border-2 border-secondary rounded">
                  <p>No Pokémon found. Try a different search term.</p>
                </div>
              )}
            </div>
          )}
          
          {/* Team Members Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
            {teamPokemon.map((pokemon, index) => (
              <div 
                key={`${pokemon.id}-${index}`}
                className="team-member-card p-2 border border-secondary rounded bg-dark relative"
                draggable={true}
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
              >
                <button 
                  className="absolute top-1 right-1 text-primary"
                  onClick={() => handleRemovePokemon(index)}
                  title="Remove from team"
                >
                  <X size={16} />
                </button>
                
                <div className="text-center">
                  <img 
                    src={pokemon.sprite} 
                    alt={pokemon.name}
                    className="w-16 h-16 mx-auto"
                  />
                  <p className="capitalize text-sm mt-1">{pokemon.name}</p>
                  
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
                </div>
              </div>
            ))}
            
            {/* Empty slots */}
            {Array(6 - teamPokemon.length).fill(0).map((_, index) => (
              <div 
                key={`empty-${index}`}
                className="empty-slot flex justify-center items-center border border-dashed border-secondary rounded h-24 hover:border-primary cursor-pointer"
                onClick={() => setShowPokemonSelector(true)}
              >
                <div className="text-center">
                  <Plus size={20} className="mx-auto text-secondary" />
                  <span className="text-xs text-secondary mt-1">Add Pokémon</span>
                </div>
              </div>
            ))}
          </div>
          
          <p className="text-xs text-secondary">
            Tip: Drag and drop to reorder your team. First Pokémon will lead in battles.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TeamCreator;