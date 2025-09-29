import { createContext, useState, useContext, useCallback } from 'react';
import { 
  getBattleHistory, 
  saveBattleResult, 
  deleteBattleResult, 
  clearBattleHistory as clearServerBattleHistory 
} from '../services/api';
import { 
  saveBattleToStorage, 
  getBattleHistoryFromStorage,
  deleteBattleFromStorage,
  clearBattleHistoryFromStorage 
} from '../services/localStorage';
import { 
  determineFirstAttacker, 
  executeTurn, 
  getAIMove, 
  generateAITeam 
} from '../utils/battleLogic';
import { normalizePokemon, getPokemonHpStat } from '../utils/pokemonHelpers';

const BattleContext = createContext();


const updateTeamHP = (team, pokemonId, newHP) => {
  return team.map(pokemon => {
    if (pokemon.id === pokemonId) {
      return { ...pokemon, currentHP: newHP };
    }
    return pokemon;
  });
};


export const useBattle = () => {
  const context = useContext(BattleContext);
  if (!context) {
    throw new Error('useBattle must be used within a BattleProvider');
  }
  return context;
};

export const BattleProvider = ({ children }) => {
  const [playerTeam, setPlayerTeam] = useState([]);
  const [aiTeam, setAiTeam] = useState([]);
  const [activePokemon, setActivePokemon] = useState(null);
  const [activeAiPokemon, setActiveAiPokemon] = useState(null);
  const [battleLog, setBattleLog] = useState([]);
  const [battleState, setBattleState] = useState('idle'); // idle, preparing, battling, finished
  const [battleResult, setBattleResult] = useState(null); // win, lose, draw
  const [difficulty, setDifficulty] = useState('medium'); // easy, medium, hard
  const [isServerAvailable, setIsServerAvailable] = useState(true);
  const [battleHistory, setBattleHistory] = useState([]);
  const [actionInProgress, setActionInProgress] = useState(false);
  const [teamSize, setTeamSize] = useState(6); // Default team size
  


// Initialize battle
const initBattle = useCallback((playerPokemonOrTeam, isTeamBattle = false, size = null) => {
  try {
    console.log("Initializing battle with:", { 
      playerData: playerPokemonOrTeam, 
      isTeamBattle, 
      size 
    });
    
    setBattleState('preparing');
    setBattleLog([]);
    
    if (!playerPokemonOrTeam) {
      console.error("No player Pokémon or team provided");
      return;
    }
    
    // Use provided team size or default to all available Pokémon
    const actualTeamSize = size || (Array.isArray(playerPokemonOrTeam) ? playerPokemonOrTeam.length : 1);
    setTeamSize(actualTeamSize);
    
    // Create a proper copy to avoid reference issues
    const playerPokemonCopy = Array.isArray(playerPokemonOrTeam) 
      ? [...playerPokemonOrTeam].slice(0, actualTeamSize)  // Limit to team size
      : [playerPokemonOrTeam];
    
    // Make sure we have at least one Pokémon
    if (playerPokemonCopy.length === 0) {
      console.error("No Pokémon in player team");
      return;
    }
    
    // Process and normalize each Pokémon
    const processedTeam = playerPokemonCopy.map(pokemon => {
      // First normalize to ensure all required fields exist
      const normalizedPokemon = normalizePokemon(pokemon);
      return normalizedPokemon;
    });
    
    console.log("Processed team:", processedTeam);
    
    setPlayerTeam(processedTeam);
    setActivePokemon(processedTeam[0]);
    
    // Reset battle result
    setBattleResult(null);
  } catch (error) {
    console.error('Error initializing battle:', error);
    setBattleLog([{ message: 'Error initializing battle. Please try again.', type: 'error' }]);
  }
}, []);
  
  // Set AI opponent
  const setAiOpponent = useCallback((pokemonOrTeam, isTeamBattle = false) => {
    try {
      const aiPokemonCopy = Array.isArray(pokemonOrTeam) 
        ? [...pokemonOrTeam].slice(0, teamSize)  // Limit to team size
        : [pokemonOrTeam];
      
      // Process and normalize each Pokémon
      const processedTeam = aiPokemonCopy.map(pokemon => {
        // First normalize to ensure all required fields exist
        const normalizedPokemon = normalizePokemon(pokemon);
        
        // Then apply any additional processing if needed
        return {
          ...normalizedPokemon,
          level: normalizedPokemon.level || 50
        };
      });
      
      if (isTeamBattle) {
        setAiTeam(processedTeam);
        setActiveAiPokemon(processedTeam[0]);
      } else {
        // Single battle
        setAiTeam(processedTeam);
        setActiveAiPokemon(processedTeam[0]);
      }
    } catch (error) {
      console.error('Error setting AI opponent:', error);
    }
  }, [teamSize]);
  
  // Generate AI team based on player's team and difficulty
  const generateAiOpponent = useCallback(async (availablePokemon, isTeamBattle = false, size = 6) => {
    if (!playerTeam.length || !availablePokemon.length) {
      console.error('Cannot generate AI opponent: missing player team or available Pokémon');
      return [];
    }
    
    // Update team size based on requested size
    setTeamSize(size);
    
    try {
      if (isTeamBattle) {
        const generatedTeam = generateAITeam(
          availablePokemon,
          playerTeam,
          difficulty,
          size
        );
        
        // Process the team to ensure it has proper move data
        const processedTeam = generatedTeam.map(pokemon => {
          // First normalize to ensure all required fields exist
          const normalizedPokemon = normalizePokemon(pokemon);
          
          return normalizedPokemon;
        });
        
        setAiTeam(processedTeam);
        setActiveAiPokemon(processedTeam[0]);
        return processedTeam;
      } else {
        // For single battle
        const playerPokemon = playerTeam[0];
        const playerStrength = playerPokemon.stats.reduce((total, stat) => total + stat.base_stat, 0);
        
        // Sort available Pokémon by stat total
        const sortedPokemon = [...availablePokemon].sort((a, b) => {
          const strengthA = a.stats.reduce((total, stat) => total + stat.base_stat, 0);
          const strengthB = b.stats.reduce((total, stat) => total + stat.base_stat, 0);
          
          return strengthA - strengthB;
        });
        
        // Apply difficulty modifier
        let targetStrength = playerStrength;
        switch (difficulty) {
          case 'easy':
            targetStrength *= 0.7;
            break;
          case 'hard':
            targetStrength *= 1.3;
            break;
          default:
            // medium difficulty, no change
            break;
        }
        
        // Find closest Pokémon to target strength
        let closestIndex = 0;
        let closestDiff = Infinity;
        
        for (let i = 0; i < sortedPokemon.length; i++) {
          const pokemon = sortedPokemon[i];
          const strength = pokemon.stats.reduce((total, stat) => total + stat.base_stat, 0);
          const diff = Math.abs(strength - targetStrength);
          
          if (diff < closestDiff) {
            closestDiff = diff;
            closestIndex = i;
          }
        }
        
        // Process AI pokemon to ensure it has proper data
        let aiPokemon = normalizePokemon(sortedPokemon[closestIndex]);
        
        setAiTeam([aiPokemon]);
        setActiveAiPokemon(aiPokemon);
        return [aiPokemon];
      }
    } catch (error) {
      console.error('Error generating AI opponent:', error);
      return [];
    }
  }, [playerTeam, difficulty]);
  
  // Start battle
  const startBattle = useCallback(() => {
    if (!activePokemon || !activeAiPokemon) {
      console.error('Player and AI Pokémon must be selected before battle');
      return;
    }
    
    // Initialize HP for all Pokémon with proper error handling
    playerTeam.forEach(pokemon => {
      try {
        // Check if stats is defined and is an array
        if (!pokemon.stats || !Array.isArray(pokemon.stats)) {
          // If stats are missing, create a default HP stat
          console.warn(`Pokemon ${pokemon.name} is missing stats, using default HP of 100`);
          pokemon.currentHP = 100;
          return;
        }
        
        const hpStat = pokemon.stats.find(stat => stat && stat.stat && stat.stat.name === 'hp');
        pokemon.currentHP = hpStat && hpStat.base_stat ? hpStat.base_stat : 100;
      } catch (error) {
        console.error(`Error initializing HP for player's ${pokemon.name}:`, error);
        pokemon.currentHP = 100; // Fallback to default HP
      }
    });
    
    aiTeam.forEach(pokemon => {
      try {
        // Check if stats is defined and is an array
        if (!pokemon.stats || !Array.isArray(pokemon.stats)) {
          // If stats are missing, create a default HP stat
          console.warn(`AI Pokemon ${pokemon.name} is missing stats, using default HP of 100`);
          pokemon.currentHP = 100;
          return;
        }
        
        const hpStat = pokemon.stats.find(stat => stat && stat.stat && stat.stat.name === 'hp');
        pokemon.currentHP = hpStat && hpStat.base_stat ? hpStat.base_stat : 100;
      } catch (error) {
        console.error(`Error initializing HP for AI's ${pokemon.name}:`, error);
        pokemon.currentHP = 100; // Fallback to default HP
      }
    });
    
    setBattleState('battling');
    setBattleLog([{ message: 'Battle started!', type: 'info' }]);
  }, [activePokemon, activeAiPokemon, playerTeam, aiTeam]);
  
  // Execute a player move
  const executePlayerMove = useCallback(async (move) => {
    if (battleState !== 'battling') return;
    
    if (actionInProgress) {
      console.log('Action already in progress, please wait');
      return;
    }
    
    setActionInProgress(true);
    
    try {
      // Safety checks for move object
      if (!move) {
        console.error('No move provided');
        setActionInProgress(false);
        return;
      }
      
      // Normalize move object 
      const playerMove = {
        name: move.name || 'Unknown Move',
        type: move.type || { name: 'normal' },
        damage_class: move.damage_class || { name: 'physical' },
        power: move.power || 40,
        accuracy: move.accuracy || 100
      };
      
      // Get AI move - ensure we have a valid move
      const rawAiMove = await getAIMove(activeAiPokemon, activePokemon);
      const aiMove = rawAiMove || {
        name: 'Struggle',
        type: { name: 'normal' },
        damage_class: { name: 'physical' },
        power: 50,
        accuracy: 100
      };
      
      // Determine who goes first
      const firstAttacker = determineFirstAttacker(activePokemon, activeAiPokemon);
      
      let newBattleLog = [...battleLog];
      let gameOver = false;
      
      console.log(`Battle turn: ${firstAttacker === 0 ? 'Player' : 'AI'} goes first`);
      
      // Execute moves in order of speed
      if (firstAttacker === 0) {
        // Player first
        const playerResult = executeTurn(activePokemon, activeAiPokemon, playerMove);
        newBattleLog.push({ ...playerResult, type: 'player' });
        
        // Update AI Pokémon HP
        const updatedActiveAiPokemon = { 
          ...activeAiPokemon, 
          currentHP: playerResult.newHP 
        };
        setActiveAiPokemon(updatedActiveAiPokemon);
        
        // IMPORTANT: Update the entire AI team's HP too
        const updatedAiTeam = updateTeamHP(aiTeam, activeAiPokemon.id, playerResult.newHP);
        setAiTeam(updatedAiTeam);
        
        // Check if AI Pokémon fainted
        if (playerResult.hasFainted) {
          // Handle AI Pokémon fainting
          gameOver = handleAIPokemonFainted(newBattleLog, updatedAiTeam);
        }
        
        // Add a small delay to make the battle feel more natural
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // If game not over and AI Pokémon still conscious, execute AI move
        if (!gameOver && !playerResult.hasFainted) {
          const aiResult = executeTurn(updatedActiveAiPokemon, activePokemon, aiMove);
          newBattleLog.push({ ...aiResult, type: 'ai' });
          
          // Update player Pokémon HP
          const updatedActivePokemon = { 
            ...activePokemon, 
            currentHP: aiResult.newHP 
          };
          setActivePokemon(updatedActivePokemon);
          
          // IMPORTANT: Update the entire player team's HP too
          const updatedPlayerTeam = updateTeamHP(playerTeam, activePokemon.id, aiResult.newHP);
          setPlayerTeam(updatedPlayerTeam);
          
          // Check if player Pokémon fainted
          if (aiResult.hasFainted) {
            // Handle player Pokémon fainting
            gameOver = handlePlayerPokemonFainted(newBattleLog, updatedPlayerTeam);
          }
        }
      } else {
        // AI first
        const aiResult = executeTurn(activeAiPokemon, activePokemon, aiMove);
        newBattleLog.push({ ...aiResult, type: 'ai' });
        
        // Update player Pokémon HP
        const updatedActivePokemon = { 
          ...activePokemon, 
          currentHP: aiResult.newHP 
        };
        setActivePokemon(updatedActivePokemon);
        
        // IMPORTANT: Update the entire player team's HP too
        const updatedPlayerTeam = updateTeamHP(playerTeam, activePokemon.id, aiResult.newHP);
        setPlayerTeam(updatedPlayerTeam);
        
        // Check if player Pokémon fainted
        if (aiResult.hasFainted) {
          // Handle player Pokémon fainting
          gameOver = handlePlayerPokemonFainted(newBattleLog, updatedPlayerTeam);
        }
        
        // Add a small delay to make the battle feel more natural
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // If game not over and player Pokémon still conscious, execute player move
        if (!gameOver && !aiResult.hasFainted) {
          const playerResult = executeTurn(updatedActivePokemon, activeAiPokemon, playerMove);
          newBattleLog.push({ ...playerResult, type: 'player' });
          
          // Update AI Pokémon HP
          const updatedActiveAiPokemon = { 
            ...activeAiPokemon, 
            currentHP: playerResult.newHP 
          };
          setActiveAiPokemon(updatedActiveAiPokemon);
          
          // IMPORTANT: Update the entire AI team's HP too
          const updatedAiTeam = updateTeamHP(aiTeam, activeAiPokemon.id, playerResult.newHP);
          setAiTeam(updatedAiTeam);
          
          // Check if AI Pokémon fainted
          if (playerResult.hasFainted) {
            // Handle AI Pokémon fainting
            gameOver = handleAIPokemonFainted(newBattleLog, updatedAiTeam);
          }
        }
      }
      
      // Update battle log
      setBattleLog(newBattleLog);
      
      // If game over, save battle result
      if (gameOver) {
        saveBattleResults();
      }
    } catch (error) {
      console.error('Error executing player move:', error);
      setBattleLog(prev => [...prev, { 
        message: 'An error occurred during the battle turn.', 
        type: 'error' 
      }]);
    } finally {
      setActionInProgress(false);
    }
  }, [activePokemon, activeAiPokemon, battleState, battleLog, actionInProgress, playerTeam, aiTeam]);
  
  // Modified handlePlayerPokemonFainted function that accepts updated team data
  const handlePlayerPokemonFainted = (battleLog, updatedTeam) => {
    if (!updatedTeam || !activePokemon) {
      console.error("Missing player team or active Pokemon in fainting handler");
      return true; // End the battle as a safety measure
    }
  
    // Check if there are remaining Pokémon in the player's team
    const remainingPokemon = updatedTeam.filter(pokemon => {
      return pokemon.id !== activePokemon.id && 
             pokemon.currentHP > 0; // Only consider Pokemon with HP > 0
    });
    
    console.log(`Player Pokemon fainted. Remaining: ${remainingPokemon.length}`, 
      remainingPokemon.map(p => `${p.name}: ${p.currentHP}HP`));
    
    if (remainingPokemon.length > 0) {
      // Switch to next Pokémon
      const nextPokemon = remainingPokemon[0];
      setActivePokemon(nextPokemon);
      
      battleLog.push({
        message: `${activePokemon.name} fainted! ${nextPokemon.name}, I choose you!`,
        type: 'info'
      });
      
      return false; // Game not over
    } else {
      // No more Pokémon, player loses
      battleLog.push({
        message: 'All your Pokémon have fainted! You lost the battle.',
        type: 'result'
      });
      
      setBattleState('finished');
      setBattleResult('lose');
      
      return true; // Game over
    }
  };
  
  // Modified handleAIPokemonFainted function that accepts updated team data
  const handleAIPokemonFainted = (battleLog, updatedTeam) => {
    if (!updatedTeam || !activeAiPokemon) {
      console.error("Missing AI team or active Pokemon in fainting handler");
      return true; // End the battle as a safety measure
    }
  
    // Check if there are remaining Pokémon in the AI's team
    const remainingPokemon = updatedTeam.filter(pokemon => {
      return pokemon.id !== activeAiPokemon.id && 
             pokemon.currentHP > 0; // Only consider Pokemon with HP > 0
    });
    
    console.log(`AI Pokemon fainted. Remaining: ${remainingPokemon.length}`, 
      remainingPokemon.map(p => `${p.name}: ${p.currentHP}HP`));
    
    if (remainingPokemon.length > 0) {
      // Switch to next Pokémon
      const nextPokemon = remainingPokemon[0];
      setActiveAiPokemon(nextPokemon);
      
      battleLog.push({
        message: `Opponent's ${activeAiPokemon.name} fainted! They send out ${nextPokemon.name}!`,
        type: 'info'
      });
      
      return false; // Game not over
    } else {
      // No more Pokémon, player wins
      battleLog.push({
        message: 'All opponent Pokémon have fainted! You won the battle!',
        type: 'result'
      });
      
      setBattleState('finished');
      setBattleResult('win');
      
      return true; // Game over
    }
  };
  
  // Modified switchPokemon function to update the entire team
  const switchPokemon = useCallback(async (newActivePokemon) => {
    if (battleState !== 'battling') {
      console.error('Cannot switch: battle not in progress');
      return;
    }
    
    if (actionInProgress) {
      console.log('Action already in progress, please wait');
      return;
    }
    
    setActionInProgress(true);
    
    try {
      // Check if Pokémon is in player's team
      const isPokemonInTeam = playerTeam.some(pokemon => pokemon.id === newActivePokemon.id);
      if (!isPokemonInTeam) {
        console.error('Selected Pokémon is not in your team');
        return;
      }
      
      // Check if Pokémon is already fainted
      if (newActivePokemon.currentHP <= 0) {
        console.error('Cannot switch to a fainted Pokémon');
        return;
      }
      
      // Get AI move
      const rawAiMove = await getAIMove(activeAiPokemon, newActivePokemon);
      const aiMove = rawAiMove;
      
      // Log the switch
      const newBattleLog = [
        ...battleLog,
        {
          message: `You withdrew ${activePokemon.name} and sent out ${newActivePokemon.name}!`,
          type: 'info'
        }
      ];
      
      // Update active Pokémon
      setActivePokemon(newActivePokemon);
      
      // Add a small delay to make the battle flow better
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Execute AI attack on the new Pokémon
      const aiResult = executeTurn(activeAiPokemon, newActivePokemon, aiMove);
      
      // Update new active Pokémon HP
      const updatedActivePokemon = { 
        ...newActivePokemon, 
        currentHP: aiResult.newHP 
      };
      setActivePokemon(updatedActivePokemon);
      
      // IMPORTANT: Update the entire player team's HP too
      const updatedPlayerTeam = updateTeamHP(playerTeam, newActivePokemon.id, aiResult.newHP);
      setPlayerTeam(updatedPlayerTeam);
      
      // Add result to log
      newBattleLog.push({ ...aiResult, type: 'ai' });
      
      // Check if new active Pokémon fainted
      let gameOver = false;
      if (aiResult.hasFainted) {
        gameOver = handlePlayerPokemonFainted(newBattleLog, updatedPlayerTeam);
      }
      
      // Update battle log
      setBattleLog(newBattleLog);
      
      // If game over, save battle result
      if (gameOver) {
        saveBattleResults();
      }
    } catch (error) {
      console.error('Error switching Pokémon:', error);
      setBattleLog(prev => [...prev, { 
        message: 'An error occurred while switching Pokémon.', 
        type: 'error' 
      }]);
    } finally {
      setActionInProgress(false);
    }
  }, [battleState, activePokemon, activeAiPokemon, playerTeam, battleLog, actionInProgress]);
  
  // Add a debug helper function to check team health status
  const debugTeamHealth = () => {
    console.log("Player Team Health:");
    playerTeam.forEach(pokemon => {
      console.log(`${pokemon.name}: ${pokemon.currentHP}/${getPokemonHpStat(pokemon)} HP`);
    });
    
    console.log("AI Team Health:");
    aiTeam.forEach(pokemon => {
      console.log(`${pokemon.name}: ${pokemon.currentHP}/${getPokemonHpStat(pokemon)} HP`);
    });
  };
  // Save battle results to history
  const saveBattleResults = useCallback(() => {
    try {
      const battleId = `battle-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      
      // Simplify team data to avoid circular references
      const playerTeamData = playerTeam.map(pokemon => ({
        id: pokemon.id,
        name: pokemon.name,
        sprite: pokemon.sprites?.front_default || pokemon.sprite || 
          `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`
      }));
      
      const aiTeamData = aiTeam.map(pokemon => ({
        id: pokemon.id,
        name: pokemon.name,
        sprite: pokemon.sprites?.front_default || pokemon.sprite || 
          `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`
      }));
      
      const timestamp = new Date().toISOString();
      
      const battleData = {
        id: battleId,
        playerTeam: playerTeamData,
        aiTeam: aiTeamData,
        result: battleResult,
        difficulty,
        teamSize,
        date: timestamp,
        timestamp: timestamp
      };
      
      console.log("Saving battle result:", battleData);
      
      // First try to save to server
      if (isServerAvailable) {
        saveBattleResult(battleData)
          .then(() => {
            console.log("Battle result saved to server successfully");
            // Also save to localStorage as backup
            saveBattleToStorage(battleData);
          })
          .catch(err => {
            console.error('Failed to save battle result to API:', err);
            setIsServerAvailable(false);
            // Fall back to localStorage
            saveBattleToStorage(battleData);
          });
      } else {
        // If server is known to be unavailable, save directly to localStorage
        saveBattleToStorage(battleData);
      }
      
      // Update local battle history state for immediate UI update
      setBattleHistory(prev => {
        const updatedHistory = [battleData, ...prev];
        console.log("Updated battle history:", updatedHistory);
        return updatedHistory;
      });
      
      console.log("Battle result saved successfully");
      
    } catch (err) {
      console.error('Failed to save battle result:', err);
    }
  }, [playerTeam, aiTeam, battleResult, difficulty, teamSize, isServerAvailable]);

  // Load battle history - FIXED TO FETCH FROM SERVER FIRST
  const loadBattleHistory = useCallback(async () => {
    try {
      let historyData = [];
      
      // Try to fetch from server first
      if (isServerAvailable) {
        try {
          console.log("Fetching battle history from server...");
          historyData = await getBattleHistory();
          console.log("Retrieved battle history from server:", historyData);
          
          // Also save to localStorage as backup
          if (Array.isArray(historyData) && historyData.length > 0) {
            historyData.forEach(battle => {
              saveBattleToStorage(battle);
            });
          }
        } catch (err) {
          console.error('Failed to fetch battle history from server, falling back to localStorage:', err);
          setIsServerAvailable(false);
          
          // Fall back to localStorage
          historyData = getBattleHistoryFromStorage();
        }
      } else {
        // If server is known to be unavailable, get directly from localStorage
        historyData = getBattleHistoryFromStorage();
      }
      
      // Ensure we have an array of valid battle data
      if (Array.isArray(historyData)) {
        // Sort by date/timestamp if available (newest first)
        const sortedHistory = [...historyData].sort((a, b) => {
          const dateA = a.timestamp || a.date || '';
          const dateB = b.timestamp || b.date || '';
          return new Date(dateB) - new Date(dateA);
        });
        
        setBattleHistory(sortedHistory);
      } else {
        console.error('Received invalid battle history format:', historyData);
        setBattleHistory([]);
      }
    } catch (err) {
      console.error('Failed to load battle history:', err);
      setBattleHistory([]);
    }
  }, [isServerAvailable]);

  // Delete a specific battle from history - FIXED TO DELETE FROM SERVER FIRST
  const deleteBattleFromHistory = useCallback(async (battleId) => {
    try {
      let serverDeleteSuccess = false;
      
      // First, try to delete from server if available
      if (isServerAvailable) {
        try {
          console.log(`Attempting to delete battle ${battleId} from server...`);
          serverDeleteSuccess = await deleteBattleResult(battleId);
          console.log(`Server deletion ${serverDeleteSuccess ? 'succeeded' : 'failed'}`);
        } catch (serverError) {
          console.error('Server deletion failed, falling back to localStorage:', serverError);
          setIsServerAvailable(false);
        }
      }
      
      // Delete from localStorage regardless of server status
      const deletedFromStorage = deleteBattleFromStorage(battleId);
      console.log(`localStorage deletion ${deletedFromStorage ? 'succeeded' : 'failed'}`);
      
      // Update local battle history state if either deletion was successful
      if (serverDeleteSuccess || deletedFromStorage) {
        setBattleHistory(prev => prev.filter(battle => battle.id !== battleId));
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error deleting battle:', error);
      return false;
    }
  }, [isServerAvailable]);

  // Clear entire battle history - FIXED TO CLEAR FROM SERVER FIRST
  const clearBattleHistory = useCallback(async () => {
    try {
      let serverClearSuccess = false;
      
      // First, try to clear from server if available
      if (isServerAvailable) {
        try {
          console.log("Attempting to clear battle history from server...");
          await clearServerBattleHistory();
          serverClearSuccess = true;
          console.log("Server battle history cleared successfully");
        } catch (serverError) {
          console.error('Server clear failed, falling back to localStorage:', serverError);
          setIsServerAvailable(false);
        }
      }
      
      // Clear from localStorage regardless of server status
      const clearedFromStorage = clearBattleHistoryFromStorage();
      console.log(`localStorage clear ${clearedFromStorage ? 'succeeded' : 'failed'}`);
      
      // Reset battle history state if either operation was successful
      if (serverClearSuccess || clearedFromStorage) {
        setBattleHistory([]);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error clearing battle history:', error);
      return false;
    }
  }, [isServerAvailable]);
  
  // Reset battle state
  const resetBattle = useCallback(() => {
    setBattleState('idle');
    setBattleLog([]);
    setBattleResult(null);
    setPlayerTeam([]);
    setAiTeam([]);
    setActivePokemon(null);
    setActiveAiPokemon(null);
    setActionInProgress(false);
    setTeamSize(6); // Reset to default team size
  }, []);
  
  const value = {
    playerTeam,
    aiTeam,
    activePokemon,
    activeAiPokemon,
    battleLog,
    battleState,
    battleResult,
    difficulty,
    battleHistory,
    actionInProgress,
    teamSize,
    isServerAvailable,
    setTeamSize,
    setDifficulty,
    initBattle,
    setAiOpponent,
    generateAiOpponent,
    startBattle,
    executePlayerMove,
    switchPokemon,
    resetBattle,
    loadBattleHistory,
    deleteBattleFromHistory,
    clearBattleHistory
  };
  
  return (
    <BattleContext.Provider value={value}>
      {children}
    </BattleContext.Provider>
  );
};