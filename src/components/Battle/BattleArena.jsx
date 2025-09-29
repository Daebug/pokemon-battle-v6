import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { 
  Swords, ShieldAlert, Zap, RefreshCcw, RotateCcw, Settings, AlertTriangle, 
  User, UserPlus, Dices, Users, RefreshCw, X, Save, Check
} from 'lucide-react';
import { useBattle } from '../../contexts/BattleContext';
import { usePokemon } from '../../contexts/PokemonContext';
import { useTeams } from '../../contexts/TeamsContext';
import PokemonSelector from './PokemonSelector';
import OpponentSelector from './OpponentSelector';
import TeamOpponentSelector from './TeamOpponentSelector';
import BattleControls from './BattleControls';
import BattleAnimation from './BattleAnimation';

const BattleArena = () => {
  const location = useLocation();
  const selectedPokemonFromNav = location.state?.selectedPokemon;
  const selectedTeamFromNav = location.state?.selectedTeam;
  const isTeamBattleFromNav = location.state?.isTeamBattle;
  
  const { 
    playerTeam, activePokemon, aiTeam, activeAiPokemon, 
    battleState, battleLog, battleResult, difficulty, actionInProgress,
    setDifficulty, initBattle, setAiOpponent, generateAiOpponent, 
    startBattle, executePlayerMove, switchPokemon, resetBattle
  } = useBattle();
  
  const { pokemonList, loading: pokemonLoading } = usePokemon();
  const { teams } = useTeams();
  
  const [selectedPokemon, setSelectedPokemon] = useState(null);
  const [selectedOpponent, setSelectedOpponent] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [opponentTeam, setOpponentTeam] = useState([]);
  const [isTeamBattle, setIsTeamBattle] = useState(false);
  const [error, setError] = useState(null);
  const [opponentSelectionMode, setOpponentSelectionMode] = useState('random'); // 'random' or 'manual'
  const [teamSizeValue, setTeamSizeValue] = useState(6);
  const [opponentTeamConfirmed, setOpponentTeamConfirmed] = useState(false);
  
  // Initialize from navigation state if available
  useEffect(() => {
    // Clear any previous state 
    resetBattle();
    
    if (selectedPokemonFromNav) {
      console.log("Initializing battle with Pokemon from navigation:", selectedPokemonFromNav);
      setSelectedPokemon(selectedPokemonFromNav);
      setIsTeamBattle(false);
    } else if (selectedTeamFromNav) {
      console.log("Initializing battle with Team from navigation:", selectedTeamFromNav);
      // Make a deep copy of the team to avoid reference issues
      const teamCopy = {
        ...selectedTeamFromNav,
        pokemon: selectedTeamFromNav.pokemon.map(pokemon => ({...pokemon}))
      };
      setSelectedTeam(teamCopy);
      setIsTeamBattle(true);
    } else {
      setIsTeamBattle(isTeamBattleFromNav || false);
    }
  }, [selectedPokemonFromNav, selectedTeamFromNav, isTeamBattleFromNav, resetBattle]);

  
  // Set up battle when selection changes
  useEffect(() => {
    if (battleState !== 'idle') return;
    
    try {
      setError(null);
      
      if (isTeamBattle && selectedTeam) {
        // Team battle setup
        initBattle(selectedTeam.pokemon, true);
      } else if (!isTeamBattle && selectedPokemon) {
        // Single battle setup
        initBattle(selectedPokemon, false);
      }
    } catch (error) {
      console.error('Error setting up battle:', error);
      setError('Failed to set up battle. Please try again.');
    }
  }, [selectedPokemon, selectedTeam, isTeamBattle, battleState, initBattle]);
  
  // Handle opponent selection change
  useEffect(() => {
    // For single battle with manual opponent selection
    if (opponentSelectionMode === 'manual' && !isTeamBattle && selectedOpponent && battleState === 'preparing') {
      try {
        // Set the selected opponent as the AI opponent
        setAiOpponent(selectedOpponent, false);
      } catch (error) {
        console.error('Error setting opponent:', error);
        setError('Failed to set opponent. Please try again.');
      }
    }
    
    // For team battle with manual opponent selection - only if team is confirmed
    if (opponentSelectionMode === 'manual' && isTeamBattle && opponentTeam.length > 0 && opponentTeamConfirmed && battleState === 'preparing') {
      try {
        // Set the selected team as the AI opponent
        setAiOpponent(opponentTeam, true);
      } catch (error) {
        console.error('Error setting opponent team:', error);
        setError('Failed to set opponent team. Please try again.');
      }
    }
  }, [selectedOpponent, opponentTeam, opponentSelectionMode, battleState, isTeamBattle, setAiOpponent, opponentTeamConfirmed]);
  
  // Get maximum possible team size based on selected team
  const getMaxTeamSize = () => {
    if (selectedTeam) {
      return selectedTeam.pokemon.length;
    }
    return 6;
  };
  
  // Handle opponent generation
  const handlePrepareAI = async () => {
    if (battleState !== 'preparing') return;
    
    try {
      setError(null);
      
      if (isTeamBattle && selectedTeam) {
        console.log("Preparing team battle with selected team:", selectedTeam);
        // Ensure we're passing the correct team to initBattle
        initBattle(selectedTeam.pokemon, true, teamSizeValue);
      } else if (!isTeamBattle && selectedPokemon) {
        console.log("Preparing single battle with:", selectedPokemon);
        initBattle(selectedPokemon, false);
      } else {
        setError('Please select a Pokémon or team first');
        return;
      }
      
      // Clear any existing AI opponent to ensure fresh generation
      if (activeAiPokemon) {
        setAiTeam([]);
        setActiveAiPokemon(null);
      }
      
      if (opponentSelectionMode === 'random') {
        // For random opponent generation
        let teamSize = isTeamBattle ? Math.min(teamSizeValue, getMaxTeamSize()) : 1;
        
        console.log(`Generating random ${isTeamBattle ? 'team' : 'opponent'} with size ${teamSize}`);
        
        // Generate random opponent based on difficulty
        const result = await generateAiOpponent(pokemonList, isTeamBattle, teamSize);
        
        if (!result || (Array.isArray(result) && result.length === 0)) {
          throw new Error('Failed to generate AI opponent');
        }
        
        console.log("Random generation successful:", result);
      } else {
        // For manual mode, verify we have opponent(s) selected
        if (!isTeamBattle && !selectedOpponent) {
          setError('Please select an opponent Pokémon');
          return;
        }
        
        if (isTeamBattle && (!opponentTeam || opponentTeam.length === 0)) {
          setError('Please select at least one opponent Pokémon for the team');
          return;
        }
        
        // For team battle, ensure the opponent team is confirmed
        if (isTeamBattle && !opponentTeamConfirmed) {
          setError('Please confirm your opponent team first by clicking "Save Opponent Team"');
          return;
        }
        
        // Set the manually selected opponent(s)
        console.log("Setting manual opponent selection");
        try {
          if (!isTeamBattle) {
            console.log("Setting single opponent:", selectedOpponent);
            await setAiOpponent(selectedOpponent, false);
          } else {
            console.log("Setting team opponents:", opponentTeam);
            await setAiOpponent(opponentTeam, true);
          }
        } catch (err) {
          console.error("Error setting manual opponent:", err);
          setError('Failed to set opponent. Please try again.');
          return;
        }
      }
    } catch (error) {
      console.error('Error preparing battle:', error);
      setError('Failed to prepare battle. Please try again.');
    }
  };

  // Save/confirm opponent team
  const confirmOpponentTeam = () => {
    if (opponentTeam.length === 0) {
      setError('Please select at least one Pokémon for the opponent team.');
      return;
    }
    
    setOpponentTeamConfirmed(true);
    setError(null);
  };
  
  // Edit opponent team
  const editOpponentTeam = () => {
    setOpponentTeamConfirmed(false);
  };

  // Start the battle
  const handleStartBattle = () => {
    if (battleState !== 'preparing' || !activeAiPokemon) {
      setError('Cannot start battle: opponent not ready');
      return;
    }
    
    try {
      console.log("Starting battle with:", {
        playerTeam,
        aiTeam,
        activePokemon,
        activeAiPokemon
      });
      
      setError(null);
      startBattle();
    } catch (error) {
      console.error('Error starting battle:', error);
      setError('Failed to start battle. Please try again.');
    }
  };

  
  // Execute move in battle
  const handleUseMove = (move) => {
    if (battleState !== 'battling') {
      setError('Cannot use move: Battle not in progress');
      return;
    }
    
    try {
      setError(null);
      executePlayerMove(move);
    } catch (error) {
      console.error('Error executing move:', error);
      setError('Failed to execute move. Please try again.');
    }
  };
  
  // Switch active Pokemon
  const handleSwitchPokemon = (pokemon) => {
    if (battleState !== 'battling') {
      setError('Cannot switch: Battle not in progress');
      return;
    }
    
    try {
      setError(null);
      switchPokemon(pokemon);
    } catch (error) {
      console.error('Error switching Pokemon:', error);
      setError('Failed to switch Pokemon. Please try again.');
    }
  };
  
  // Reset battle state
  const handleResetBattle = () => {
    try {
      resetBattle();
      setSelectedPokemon(null);
      setSelectedOpponent(null);
      setSelectedTeam(null);
      setOpponentTeam([]);
      setError(null);
      setOpponentSelectionMode('random');
      setTeamSizeValue(6);
      setOpponentTeamConfirmed(false);
    } catch (error) {
      console.error('Error resetting battle:', error);
      setError('Failed to reset battle. Please try refreshing the page.');
    }
  };
  
  // Toggle battle type
  const handleToggleBattleType = () => {
    if (battleState !== 'idle') {
      // Can't change battle type during active battle
      setError('Cannot change battle type during active battle');
      return;
    }
    
    setIsTeamBattle(!isTeamBattle);
    setSelectedPokemon(null);
    setSelectedOpponent(null);
    setSelectedTeam(null);
    setOpponentTeam([]);
    setError(null);
    setOpponentTeamConfirmed(false);
  };
  
  // Toggle opponent selection mode
  const handleToggleOpponentMode = () => {
    if (battleState !== 'preparing') return;
    
    // Reset any selected opponent when switching modes
    if (!isTeamBattle) {
      setSelectedOpponent(null);
    } else {
      setOpponentTeam([]);
      setOpponentTeamConfirmed(false);
    }
    setOpponentSelectionMode(prev => prev === 'random' ? 'manual' : 'random');
  };
  
  // Handle team size change
  const handleTeamSizeChange = (e) => {
    const size = parseInt(e.target.value, 10);
    setTeamSizeValue(size);
  };
  
  // Handle adding an opponent to the team
  const handleAddOpponent = (pokemon) => {
    if (opponentTeamConfirmed) {
      setError('Team is already confirmed. Click "Edit Team" to make changes.');
      return;
    }
    
    if (opponentTeam.length >= teamSizeValue) {
      setError(`Opponent team can only have up to ${teamSizeValue} Pokémon`);
      return;
    }
    
    if (opponentTeam.some(p => p.id === pokemon.id)) {
      setError('This Pokémon is already in the opponent team');
      return;
    }
    
    setOpponentTeam([...opponentTeam, pokemon]);
    setError(null);
  };
  
  // Remove Pokémon from opponent team
  const handleRemoveOpponent = (index) => {
    if (opponentTeamConfirmed) {
      setError('Team is already confirmed. Click "Edit Team" to make changes.');
      return;
    }
    
    const newTeam = [...opponentTeam];
    newTeam.splice(index, 1);
    setOpponentTeam(newTeam);
  };
  
  // Randomize opponent team
  const handleRandomizeOpponentTeam = async () => {
    try {
      setError(null);
      
      if (opponentTeamConfirmed) {
        const shouldEdit = window.confirm('Team is already confirmed. Do you want to make changes?');
        if (shouldEdit) {
          setOpponentTeamConfirmed(false);
        } else {
          return;
        }
      }
      
      // Only randomize if there is no team already selected or if the team is empty
      if (isTeamBattle) {
        // Check if there is already a manually selected team with pokémon
        if (opponentTeam.length > 0) {
          const shouldReplace = window.confirm('This will replace your current opponent team selection. Continue?');
          if (!shouldReplace) {
            return;
          }
        }
        
        const teamSize = Math.min(teamSizeValue, getMaxTeamSize());
        const result = await generateAiOpponent(pokemonList, true, teamSize);
        
        if (result && result.length > 0) {
          setOpponentTeam(result);
        } else {
          setError('Failed to generate opponent team. Please try again or select manually.');
        }
      } else {
        // Single battle
        if (selectedOpponent) {
          const shouldReplace = window.confirm('This will replace your current opponent selection. Continue?');
          if (!shouldReplace) {
            return;
          }
        }
        
        const result = await generateAiOpponent(pokemonList, false, 1);
        
        if (result && result.length > 0) {
          setSelectedOpponent(result[0]);
        } else {
          setError('Failed to generate opponent. Please try again or select manually.');
        }
      }
    } catch (error) {
      console.error('Error generating random opponent:', error);
      setError('Failed to generate random opponent. Please try again.');
    }
  };

  if (pokemonLoading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
        <p className="mt-4">Loading battle data...</p>
      </div>
    );
  }
  
  return (
    <div className="battle-container">
      <div className="mb-8 text-center">
        <h2 className="text-3xl cyberpunk-glow">CYBER-BATTLE ARENA</h2>
        <p className="mt-2">Test your skills in the digital battlefield</p>
      </div>
      
      {/* Error display */}
      {error && (
        <div className="error-message mb-4 p-3 border border-primary text-primary rounded flex items-start">
          <AlertTriangle size={20} className="mr-2 flex-shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}
      
      {/* Battle Type Selection */}
      {battleState === 'idle' && (
        <div className="mb-8">
          <div className="flex justify-center gap-4 mb-6">
            <button 
              className={`pixel-btn flex items-center ${!isTeamBattle ? 'cyberpunk-border' : ''}`}
              onClick={() => setIsTeamBattle(false)}
            >
              <Swords size={16} className="mr-1" />
              Single Battle
            </button>
            
            <button 
              className={`pixel-btn flex items-center ${isTeamBattle ? 'cyberpunk-border' : ''}`}
              onClick={() => setIsTeamBattle(true)}
            >
              <ShieldAlert size={16} className="mr-1" />
              Team Battle
            </button>
          </div>
          
          {isTeamBattle ? (
            <div className="team-selection">
              <h3 className="text-xl mb-4 text-center">Select Your Team</h3>
              
              {teams.length === 0 ? (
                <div className="text-center py-6">
                  <p className="mb-4">You don't have any teams yet.</p>
                  <Link to="/teams/create" className="pixel-btn">
                    Create a Team
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {teams.map(team => (
                    <button
                      key={team.id}
                      className={`p-4 text-left border-2 ${
                        selectedTeam?.id === team.id 
                          ? 'border-primary cyberpunk-glow' 
                          : 'border-secondary hover:border-primary'
                      } rounded`}
                      onClick={() => setSelectedTeam(team)}
                    >
                      <h4 className="text-lg font-bold">{team.name}</h4>
                      <p className="text-sm text-secondary">{team.pokemon.length}/6 Pokémon</p>
                      
                      <div className="flex flex-wrap gap-2 mt-2">
                        {team.pokemon.map((pokemon, index) => (
                          <div 
                            key={`${pokemon.id}-${index}`}
                            className="w-10 h-10"
                          >
                            <img 
                              src={pokemon.sprite} 
                              alt={pokemon.name}
                              className="w-full h-full"
                            />
                          </div>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Team Size Selector (only if a team is selected) */}
              {(selectedTeam && selectedTeam.pokemon.length > 0) && (
                <div className="team-size-selector mt-4 p-4 border-2 border-secondary rounded">
                  <h4 className="text-lg mb-2">Battle Team Size</h4>
                  <p className="text-sm mb-3">Choose how many Pokémon to use in battle (1-{getMaxTeamSize()})</p>
                  
                  <div className="flex items-center">
                    <input 
                      type="range" 
                      min="1" 
                      max={getMaxTeamSize()} 
                      value={teamSizeValue}
                      onChange={handleTeamSizeChange}
                      className="w-full h-2 bg-dark rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="ml-3 w-8 text-center">{teamSizeValue}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="pokemon-selection">
              <h3 className="text-xl mb-4 text-center">Select Your Pokémon</h3>
              
              <PokemonSelector 
                pokemonList={pokemonList}
                onSelect={setSelectedPokemon}
                selectedPokemon={selectedPokemon}
              />
            </div>
          )}
          
          {/* Start Battle Button */}
          {(selectedPokemon || selectedTeam) && (
            <div className="mt-6 text-center">
              <button 
                className="pixel-btn flex items-center mx-auto"
                onClick={handlePrepareAI}
              >
                <Zap size={16} className="mr-1" />
                Prepare Battle
              </button>
            </div>
          )}
        </div>
      )}
      
      {/* Settings for AI difficulty and opponent selection */}
      {(battleState === 'preparing' && !activeAiPokemon) && (
        <div className="settings-container cyberpunk-border p-4 max-w-2xl mx-auto">
          <h3 className="text-xl mb-4 flex items-center">
            <Settings size={18} className="mr-2" />
            Battle Settings
          </h3>
          
          {/* Difficulty selection */}
          <div className="mb-6">
            <label className="block mb-2">Difficulty Level:</label>
            <div className="flex gap-2">
              <button 
                className={`flex-1 py-2 px-4 rounded ${difficulty === 'easy' ? 'cyberpunk-border' : 'border border-secondary'}`}
                onClick={() => setDifficulty('easy')}
              >
                Easy
              </button>
              <button 
                className={`flex-1 py-2 px-4 rounded ${difficulty === 'medium' ? 'cyberpunk-border' : 'border border-secondary'}`}
                onClick={() => setDifficulty('medium')}
              >
                Medium
              </button>
              <button 
                className={`flex-1 py-2 px-4 rounded ${difficulty === 'hard' ? 'cyberpunk-border' : 'border border-secondary'}`}
                onClick={() => setDifficulty('hard')}
              >
                Hard
              </button>
            </div>
          </div>
          
          {/* Opponent selection mode */}
          <div className="mb-6">
            <label className="block mb-2">Opponent Selection:</label>
            <div className="flex gap-2">
              <button 
                className={`flex-1 py-2 px-4 rounded flex items-center justify-center ${opponentSelectionMode === 'random' ? 'cyberpunk-border' : 'border border-secondary'}`}
                onClick={() => setOpponentSelectionMode('random')}
              >
                <Dices size={16} className="mr-1" />
                Random
              </button>
              <button 
                className={`flex-1 py-2 px-4 rounded flex items-center justify-center ${opponentSelectionMode === 'manual' ? 'cyberpunk-border' : 'border border-secondary'}`}
                onClick={() => setOpponentSelectionMode('manual')}
              >
                <User size={16} className="mr-1" />
                Choose
              </button>
            </div>
          </div>
          
          {/* Manual opponent selection */}
          {opponentSelectionMode === 'manual' && (
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg flex items-center">
                  {isTeamBattle ? (
                    <>
                      <Users size={16} className="mr-1" />
                      Select Opponent Team ({opponentTeam.length}/{teamSizeValue})
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} className="mr-1" />
                      Select Opponent
                    </>
                  )}
                </h3>
                
                <button 
                  className="pixel-btn py-1 px-2 text-sm flex items-center"
                  onClick={handleRandomizeOpponentTeam}
                >
                  <RefreshCw size={14} className="mr-1" />
                  Randomize
                </button>
              </div>
              
              {/* Show opponent team if in team battle mode */}
              {isTeamBattle && (
                <div className="mb-4 p-3 border border-secondary rounded bg-dark bg-opacity-50">
                  {opponentTeam.length === 0 ? (
                    <div className="text-center py-2">
                      <p>No opponents selected yet.</p>
                      <p className="text-xs text-secondary mt-1">Select Pokémon below or use the Randomize button</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {opponentTeam.map((pokemon, index) => (
                          <div 
                            key={`opponent-${pokemon.id}-${index}`} 
                            className="opponent-member relative w-16 text-center"
                          >
                            {!opponentTeamConfirmed && (
                              <button 
                                className="absolute -top-1 -right-1 bg-primary text-dark rounded-full w-5 h-5 flex items-center justify-center"
                                onClick={() => handleRemoveOpponent(index)}
                              >
                                <X size={12} />
                              </button>
                            )}
                            <img 
                              src={pokemon.sprites.front_default} 
                              alt={pokemon.name}
                              className="w-full"
                            />
                            <p className="text-xs capitalize truncate">{pokemon.name}</p>
                          </div>
                        ))}
                      </div>
                      
                      <div className="flex justify-center mt-2">
                        {!opponentTeamConfirmed ? (
                          <button 
                            className="pixel-btn py-1 px-3 text-sm flex items-center"
                            onClick={confirmOpponentTeam}
                          >
                            <Save size={14} className="mr-1" />
                            Save Opponent Team
                          </button>
                        ) : (
                          <div className="flex gap-3">
                            <div className="flex items-center text-accent">
                              <Check size={16} className="mr-1" />
                              <span>Team Confirmed</span>
                            </div>
                            <button 
                              className="text-secondary underline text-sm"
                              onClick={editOpponentTeam}
                            >
                              Edit Team
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {/* Opponent selector based on battle type */}
              {isTeamBattle ? (
                !opponentTeamConfirmed && (
                  <TeamOpponentSelector 
                    pokemonList={pokemonList}
                    onAddPokemon={handleAddOpponent}
                    onRemovePokemon={handleRemoveOpponent}
                    selectedTeam={opponentTeam}
                    maxSelections={teamSizeValue}
                    onRandomize={handleRandomizeOpponentTeam}
                  />
                )
              ) : (
                <OpponentSelector 
                  pokemonList={pokemonList}
                  onSelect={setSelectedOpponent}
                  selectedPokemon={selectedOpponent}
                />
              )}
            </div>
          )}
          
          <div className="text-center">
            <button 
              className="pixel-btn"
              onClick={handlePrepareAI}
              disabled={actionInProgress || (
                opponentSelectionMode === 'manual' && (
                  (!isTeamBattle && !selectedOpponent) || 
                  (isTeamBattle && (!opponentTeam.length || !opponentTeamConfirmed))
                )
              )}
            >
              {actionInProgress ? (
                <>
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-light border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite] mr-2"></span>
                  Generating...
                </>
              ) : (
                isTeamBattle && opponentSelectionMode === 'manual' ? 
                  opponentTeamConfirmed ? 'Confirm & Continue' : 'Save Team First' :
                  opponentSelectionMode === 'random' ? 'Generate Random Opponent' : 'Confirm Opponent'
              )}
            </button>
          </div>
        </div>
      )}
      
      {/* Battle Arena */}
      {(battleState === 'preparing' && activeAiPokemon) && (
        <div className="battle-preview cyberpunk-border p-6">
          <h3 className="text-xl mb-4 text-center">Battle Preview</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Player Side */}
            <div className="player-side text-center p-4 border border-secondary rounded">
              <h4 className="text-lg mb-2">Your {isTeamBattle ? 'Team' : 'Pokémon'}</h4>
              
              {isTeamBattle ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {playerTeam.map((pokemon, index) => (
                    <div key={index} className="w-16">
                      <img 
                        src={pokemon.sprites?.front_default || pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-full"
                      />
                      <p className="text-xs capitalize truncate">{pokemon.name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center">
                  <img 
                    src={activePokemon.sprites.front_default} 
                    alt={activePokemon.name}
                    className="w-32 h-32 mx-auto"
                  />
                  <p className="capitalize text-lg cyberpunk-glow">{activePokemon.name}</p>
                  <div className="flex justify-center gap-2 mt-2">
                    {activePokemon.types.map(type => (
                      <span 
                        key={type.type.name} 
                        className={`type-${type.type.name} px-2 py-1 rounded text-xs uppercase`}
                      >
                        {type.type.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            {/* AI Side */}
            <div className="ai-side text-center p-4 border border-secondary rounded">
              <h4 className="text-lg mb-2">Opponent {isTeamBattle ? 'Team' : 'Pokémon'}</h4>
              
              {isTeamBattle ? (
                <div className="flex flex-wrap justify-center gap-2">
                  {aiTeam.map((pokemon, index) => (
                    <div key={index} className="w-16">
                      <img 
                        src={pokemon.sprites?.front_default} 
                        alt={pokemon.name}
                        className="w-full"
                      />
                      <p className="text-xs capitalize truncate">{pokemon.name}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center">
                  <img 
                    src={activeAiPokemon.sprites.front_default} 
                    alt={activeAiPokemon.name}
                    className="w-32 h-32 mx-auto"
                  />
                  <p className="capitalize text-lg cyberpunk-glow">{activeAiPokemon.name}</p>
                  <div className="flex justify-center gap-2 mt-2">
                    {activeAiPokemon.types.map(type => (
                      <span 
                        key={type.type.name} 
                        className={`type-${type.type.name} px-2 py-1 rounded text-xs uppercase`}
                      >
                        {type.type.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-6 text-center">
            <button 
              className="pixel-btn flex items-center mx-auto"
              onClick={handleStartBattle}
              disabled={actionInProgress}
            >
              <Swords size={16} className="mr-1" />
              Start Battle
            </button>
          </div>
        </div>
      )}
      
      {/* Active Battle */}
      {battleState === 'battling' && (
        <div className="battle-arena">
          <BattleAnimation 
            playerPokemon={activePokemon}
            aiPokemon={activeAiPokemon}
            battleLog={battleLog}
          />
          
          <BattleControls 
            playerPokemon={activePokemon}
            playerTeam={playerTeam}
            onUseMove={handleUseMove}
            onSwitchPokemon={handleSwitchPokemon}
            battleLog={battleLog}
            actionInProgress={actionInProgress}
          />
        </div>
      )}
      
      {/* Battle Results */}
      {battleState === 'finished' && (
        <div className="battle-results cyberpunk-border p-6 text-center">
          <h3 className={`text-2xl mb-4 ${battleResult === 'win' ? 'text-accent' : 'text-primary'}`}>
            {battleResult === 'win' ? 'Victory!' : 'Defeat!'}
          </h3>
          
          <p className="mb-6">
            {battleResult === 'win' 
              ? 'Congratulations! You have defeated your opponent.' 
              : 'Your Pokémon have been defeated. Better luck next time!'}
          </p>
          
          <div className="battle-summary mb-6">
            <h4 className="text-xl mb-2">Battle Summary</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 border border-secondary rounded">
                <h5 className="mb-2">Your Team</h5>
                <div className="flex flex-wrap justify-center gap-2">
                  {playerTeam.map((pokemon, index) => (
                    <div 
                      key={index} 
                      className={`w-16 text-center ${pokemon.currentHP <= 0 ? 'opacity-50' : ''}`}
                    >
                      <img 
                        src={pokemon.sprites?.front_default || pokemon.sprite} 
                        alt={pokemon.name}
                        className="w-full"
                      />
                      <p className="text-xs capitalize truncate">{pokemon.name}</p>
                      {pokemon.currentHP !== undefined && (
                        <p className="text-xs">
                          {pokemon.currentHP > 0 
                            ? `${Math.round(pokemon.currentHP)}HP` 
                            : 'Fainted'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="p-3 border border-secondary rounded">
                <h5 className="mb-2">Opponent Team</h5>
                <div className="flex flex-wrap justify-center gap-2">
                  {aiTeam.map((pokemon, index) => (
                    <div 
                      key={index} 
                      className={`w-16 text-center ${pokemon.currentHP <= 0 ? 'opacity-50' : ''}`}
                    >
                      <img 
                        src={pokemon.sprites?.front_default} 
                        alt={pokemon.name}
                        className="w-full"
                      />
                      <p className="text-xs capitalize truncate">{pokemon.name}</p>
                      {pokemon.currentHP !== undefined && (
                        <p className="text-xs">
                          {pokemon.currentHP > 0 
                            ? `${Math.round(pokemon.currentHP)}HP` 
                            : 'Fainted'}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="battle-log cyberpunk-border p-3 mb-6 max-h-40 overflow-y-auto text-left">
            <h4 className="mb-2">Battle Log</h4>
            
            {battleLog.map((log, index) => (
              <div key={index} className={`log-entry ${log.type}`}>
                {log.message}
              </div>
            ))}
          </div>
          
          <div className="flex justify-center gap-4">
            <button 
              className="pixel-btn flex items-center"
              onClick={handleResetBattle}
            >
              <RotateCcw size={16} className="mr-1" />
              New Battle
            </button>
            
            <Link to="/history" className="pixel-btn flex items-center">
              <RefreshCcw size={16} className="mr-1" />
              View History
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default BattleArena;