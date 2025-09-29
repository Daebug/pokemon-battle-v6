import { useState, useEffect, useCallback } from 'react';
import { Swords, Users, RefreshCw, AlertTriangle } from 'lucide-react';

const BattleControls = ({ playerPokemon, playerTeam, onUseMove, onSwitchPokemon, battleLog, actionInProgress }) => {
  const [availableMoves, setAvailableMoves] = useState([]);
  const [showMoves, setShowMoves] = useState(true);
  const [loadingMoves, setLoadingMoves] = useState(false);
  const [moveError, setMoveError] = useState(null);


  const fetchMoveDetails = useCallback(async (moveUrl) => {
    if (!moveUrl || typeof moveUrl !== 'string' || !moveUrl.includes('pokeapi.co')) {
      return null;
    }
    
    try {
      const response = await fetch(moveUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch move: ${response.status}`);
      }
      
      const moveData = await response.json();
      return {
        name: moveData.name,
        type: { name: moveData.type.name },
        damage_class: { name: moveData.damage_class.name },
        power: moveData.power,
        accuracy: moveData.accuracy,
        pp: moveData.pp,
        // Additional properties if needed
        priority: moveData.priority,
        effect_chance: moveData.effect_chance,
        effect_entries: moveData.effect_entries
      };
    } catch (error) {
      console.error(`Error fetching move details from ${moveUrl}:`, error);
      return null;
    }
  }, []);
  
  // Replace your existing useEffect for loading moves with this updated version
  useEffect(() => {
    if (!playerPokemon) return;
    
    const fetchMoves = async () => {
      try {
        setLoadingMoves(true);
        setMoveError(null);
        
        // Check if Pokémon has moves
        if (!playerPokemon.moves || !Array.isArray(playerPokemon.moves) || playerPokemon.moves.length === 0) {
          // Create default moves based on Pokémon's type as a last resort
          const defaultType = playerPokemon.types && playerPokemon.types[0] ? 
            (playerPokemon.types[0].type ? playerPokemon.types[0].type.name : playerPokemon.types[0].name) : 
            'normal';
          
          const defaultMoves = [
            {
              name: `${defaultType} attack`,
              type: { name: defaultType },
              damage_class: { name: 'physical' },
              power: 70,
              accuracy: 95
            },
            {
              name: 'tackle',
              type: { name: 'normal' },
              damage_class: { name: 'physical' },
              power: 40,
              accuracy: 100
            },
            {
              name: 'quick attack',
              type: { name: 'normal' },
              damage_class: { name: 'physical' },
              power: 40,
              accuracy: 100
            },
            {
              name: 'defense curl',
              type: { name: 'normal' },
              damage_class: { name: 'status' },
              power: null,
              accuracy: 100
            }
          ];
          
          setAvailableMoves(defaultMoves);
          return;
        }
        
        // Get up to 4 moves for the Pokémon
        const movesToFetch = playerPokemon.moves.slice(0, 4);
        const validMoves = [];
        
        for (const moveData of movesToFetch) {
          // Handle different move data structures
          let moveUrl = null;
          
          if (moveData.move && moveData.move.url) {
            // Standard PokeAPI format
            moveUrl = moveData.move.url;
          } else if (moveData.url) {
            // Direct move object with URL
            moveUrl = moveData.url;
          }
          
          if (moveUrl) {
            // Fetch move details from API
            const moveDetails = await fetchMoveDetails(moveUrl);
            
            if (moveDetails) {
              validMoves.push(moveDetails);
              continue;
            }
          }
          
          // Fallback if we couldn't fetch details or there's no URL
          if (moveData.move) {
            const fallbackMove = {
              name: moveData.move.name || "unknown move",
              type: { name: moveData.move.type?.name || playerPokemon.types[0]?.type?.name || 'normal' },
              damage_class: { name: moveData.move.damage_class?.name || 'physical' },
              power: moveData.move.power || 40,
              accuracy: moveData.move.accuracy || 100
            };
            validMoves.push(fallbackMove);
          } else if (typeof moveData === 'object') {
            const fallbackMove = {
              name: moveData.name || "unknown move",
              type: { name: moveData.type?.name || playerPokemon.types[0]?.type?.name || 'normal' },
              damage_class: { name: moveData.damage_class?.name || 'physical' },
              power: moveData.power || 40,
              accuracy: moveData.accuracy || 100
            };
            validMoves.push(fallbackMove);
          }
        }
        
        // Fill in with default moves if we don't have enough
        if (validMoves.length === 0) {
          const defaultType = playerPokemon.types && playerPokemon.types[0] ? 
            (playerPokemon.types[0].type ? playerPokemon.types[0].type.name : playerPokemon.types[0].name) : 
            'normal';
            
          validMoves.push({
            name: 'tackle',
            type: { name: 'normal' },
            damage_class: { name: 'physical' },
            power: 40,
            accuracy: 100
          });
          
          validMoves.push({
            name: `${defaultType} attack`,
            type: { name: defaultType },
            damage_class: { name: 'physical' },
            power: 70,
            accuracy: 95
          });
        }
        
        setAvailableMoves(validMoves);
      } catch (error) {
        console.error('Error fetching move details:', error);
        setMoveError('Failed to load moves. Using default moves instead.');
        
        // Fallback to basic moves if API fails
        const defaultType = playerPokemon.types && playerPokemon.types[0] ? 
          (playerPokemon.types[0].type ? playerPokemon.types[0].type.name : playerPokemon.types[0].name) : 
          'normal';
          
        setAvailableMoves([
          {
            name: "tackle",
            type: { name: 'normal' },
            damage_class: { name: 'physical' },
            power: 40,
            accuracy: 100
          },
          {
            name: `${defaultType} attack`,
            type: { name: defaultType },
            damage_class: { name: 'physical' },
            power: 70,
            accuracy: 95
          }
        ]);
      } finally {
        setLoadingMoves(false);
      }
    };
    
    fetchMoves();
  }, [playerPokemon, fetchMoveDetails]);


  const handleUseMove = (move) => {
    if (actionInProgress) return;
    onUseMove(move);
  };
  
  const handleSwitchPokemon = (pokemon) => {
    if (actionInProgress) return;
    onSwitchPokemon(pokemon);
    setShowMoves(true); // Reset to moves view after switching
  };
  
  // Get type color CSS class
  const getTypeColor = (type) => {
    if (!type) return 'type-normal';
    return `type-${typeof type === 'string' ? type : type.name}`;
  };
  
  // Get available Pokémon to switch to (not fainted and not active)
  const getAvailablePokemon = () => {
    if (!playerTeam || !Array.isArray(playerTeam) || !playerPokemon) return [];
    
    return playerTeam.filter(pokemon => 
      pokemon.id !== playerPokemon.id && 
      (pokemon.currentHP === undefined || pokemon.currentHP > 0)
    );
  };
  
  if (!playerPokemon) {
    return (
      <div className="battle-controls mt-4 cyberpunk-border p-4 text-center">
        <p>No active Pokémon available</p>
      </div>
    );
  }
  
  return (
    <div className="battle-controls mt-4 cyberpunk-border p-4">
      {/* Player info */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg capitalize">{playerPokemon.name}</h3>
          <div className="health-bar mt-1">
            <div 
              className="health-bar-fill"
              style={{ 
                width: `${(playerPokemon.currentHP / playerPokemon.stats.find(stat => stat.stat.name === 'hp').base_stat) * 100}%` 
              }}
            ></div>
            <span className="health-text">
              {Math.floor(playerPokemon.currentHP)}/{playerPokemon.stats.find(stat => stat.stat.name === 'hp').base_stat} HP
            </span>
          </div>
        </div>
        
        {/* Tab controls */}
        <div className="flex">
          <button 
            className={`px-4 py-2 flex items-center ${showMoves ? 'cyberpunk-border' : ''}`}
            onClick={() => setShowMoves(true)}
            disabled={actionInProgress}
          >
            <Swords size={16} className="mr-1" />
            Moves
          </button>
          {playerTeam.length > 1 && (
            <button 
              className={`px-4 py-2 flex items-center ${!showMoves ? 'cyberpunk-border' : ''}`}
              onClick={() => setShowMoves(false)}
              disabled={actionInProgress}
            >
              <Users size={16} className="mr-1" />
              Switch
            </button>
          )}
        </div>
      </div>
      
      {/* Action in progress indicator */}
      {actionInProgress && (
        <div className="text-center py-2 mb-4 bg-opacity-20 bg-secondary rounded">
          <div className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite] mr-2"></div>
          <span>Battle action in progress...</span>
        </div>
      )}
      
      {/* Error message */}
      {moveError && (
        <div className="flex items-center gap-2 text-primary text-sm mb-4 p-2 border border-primary rounded">
          <AlertTriangle size={14} />
          <span>{moveError}</span>
        </div>
      )}
      
      {/* Move selection */}
      {showMoves ? (
        <div className="moves-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
          {loadingMoves ? (
            <div className="col-span-2 text-center py-4">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
              <p className="mt-2">Loading moves...</p>
            </div>
          ) : (
            <>
              {availableMoves.map((move, index) => (
                <button 
                  key={index}
                  className={`move-button ${getTypeColor(move.type)}`}
                  onClick={() => handleUseMove(move)}
                  disabled={actionInProgress}
                >
                  <div className="flex justify-between items-center">
                    <span className="capitalize">{move.name.replace('-', ' ')}</span>
                    {move.power && (
                      <span className="text-sm">Power: {move.power}</span>
                    )}
                  </div>
                  <div className="flex justify-between items-center mt-1 text-xs">
                    <span className="capitalize">{move.damage_class?.name || 'status'}</span>
                    {move.accuracy && (
                      <span>Acc: {move.accuracy}%</span>
                    )}
                  </div>
                </button>
              ))}
              
              {/* Placeholder for fewer than 4 moves */}
              {Array(Math.max(0, 4 - availableMoves.length)).fill(0).map((_, index) => (
                <div 
                  key={`empty-${index}`}
                  className="move-button opacity-50 cursor-not-allowed"
                >
                  <div className="flex justify-center items-center h-full">
                    <span className="text-sm">No Move</span>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      ) : (
        // Pokémon selection for switching
        <div className="pokemon-switch-grid grid grid-cols-1 sm:grid-cols-2 gap-3">
          {getAvailablePokemon().length > 0 ? (
            getAvailablePokemon().map((pokemon, index) => (
              <button 
                key={index}
                className="team-pokemon p-2 flex items-center hover:bg-dark hover:bg-opacity-50 rounded"
                onClick={() => handleSwitchPokemon(pokemon)}
                disabled={actionInProgress}
              >
                <img 
                  src={pokemon.sprites?.front_default || pokemon.sprite} 
                  alt={pokemon.name}
                  className="w-16 h-16"
                />
                
                <div className="ml-2">
                  <p className="capitalize">{pokemon.name}</p>
                  <div className="flex gap-1 mt-1">
                    {pokemon.types.map(type => (
                      <span 
                        key={typeof type === 'object' ? type.type.name : type.name} 
                        className={`type-${typeof type === 'object' ? type.type.name : type.name} px-1 py-0.5 rounded text-[10px] uppercase`}
                      >
                        {typeof type === 'object' ? type.type.name : type.name}
                      </span>
                    ))}
                  </div>
                  
                  <div className="health-bar mt-1 h-3">
                    <div 
                      className="health-bar-fill"
                      style={{ 
                        width: `${(pokemon.currentHP / pokemon.stats.find(stat => stat.stat.name === 'hp').base_stat) * 100}%` 
                      }}
                    ></div>
                  </div>
                </div>
              </button>
            ))
          ) : (
            <div className="col-span-2 text-center p-4">
              <p>No other Pokémon available to switch to.</p>
            </div>
          )}
        </div>
      )}
      
      {/* Battle log */}
      <div className="battle-log mt-4 p-2 max-h-32 overflow-y-auto">
        <h4 className="mb-2 flex items-center">
          <RefreshCw size={14} className="mr-1" />
          Battle Log
        </h4>
        
        {battleLog.length > 0 ? (
          battleLog.slice(-5).map((log, index) => (
            <div 
              key={index} 
              className={`log-entry ${log.type === 'player' ? 'log-player' : log.type === 'ai' ? 'log-opponent' : ''}`}
            >
              {log.message}
            </div>
          ))
        ) : (
          <div className="text-center text-sm opacity-70">
            <p>The battle is about to begin!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BattleControls;