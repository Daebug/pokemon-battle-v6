// Constants for localStorage keys
const FAVORITES_KEY = 'cyberpokemon_favorites';
const TEAMS_KEY = 'cyberpokemon_teams';
const BATTLE_HISTORY_KEY = 'cyberpokemon_battle_history';

// ==================== Favorites functions ====================

// Get favorites from localStorage
export const getFavoritesFromStorage = () => {
  try {
    const favoritesData = localStorage.getItem(FAVORITES_KEY);
    if (!favoritesData) return [];
    
    return JSON.parse(favoritesData);
  } catch (error) {
    console.error('Error getting favorites from localStorage:', error);
    return [];
  }
};

// Save all favorites to localStorage
export const saveFavoritesToStorage = (favorites) => {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    return true;
  } catch (error) {
    console.error('Error saving favorites to localStorage:', error);
    return false;
  }
};

// Add a favorite to localStorage
export const addFavoriteToStorage = (pokemon) => {
  try {
    const favorites = getFavoritesFromStorage();
    
    // Check if already in favorites
    if (favorites.some(fav => Number(fav.id) === Number(pokemon.id))) {
      return false;
    }
    
    // Create simplified Pokemon object for storage
    const simplifiedPokemon = {
      id: pokemon.id,
      name: pokemon.name,
      sprite: pokemon.sprites?.front_default || pokemon.sprite,
      types: pokemon.types,
      addedAt: new Date().toISOString()
    };
    
    favorites.push(simplifiedPokemon);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    
    return true;
  } catch (error) {
    console.error('Error adding favorite to localStorage:', error);
    return false;
  }
};

// Remove a favorite from localStorage with improved error handling
export const removeFavoriteFromStorage = (id) => {
  try {
    // Get current favorites
    const favoritesData = localStorage.getItem(FAVORITES_KEY);
    if (!favoritesData) {
      console.log('No favorites found in localStorage');
      return false;
    }
    
    // Parse the data
    let favorites = [];
    try {
      favorites = JSON.parse(favoritesData);
      if (!Array.isArray(favorites)) {
        console.error('Favorites data is not an array:', favorites);
        favorites = [];
      }
    } catch (parseError) {
      console.error('Error parsing favorites from localStorage:', parseError);
      return false;
    }
    
    // Convert ID to number for consistent comparison
    const numericId = Number(id);
    
    // Check if the favorite exists before trying to remove
    const initialLength = favorites.length;
    const updatedFavorites = favorites.filter(fav => Number(fav.id) !== numericId);
    
    // Only save if we actually removed something
    if (updatedFavorites.length !== initialLength) {
      // Save updated favorites back to localStorage
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(updatedFavorites));
      console.log(`Successfully removed favorite with ID ${id} from localStorage`);
      return true;
    } else {
      console.log(`Favorite with ID ${id} not found in localStorage`);
      return false;
    }
  } catch (error) {
    console.error('Error removing favorite from localStorage:', error);
    return false;
  }
};


// ==================== Teams functions ====================

// Get all teams from localStorage
export const getTeamsFromStorage = () => {
  try {
    const teamsData = localStorage.getItem(TEAMS_KEY);
    if (!teamsData) return [];
    
    return JSON.parse(teamsData);
  } catch (error) {
    console.error('Error getting teams from localStorage:', error);
    return [];
  }
};

// Get a single team by ID
export const getTeamFromStorage = (id) => {
  try {
    const teams = getTeamsFromStorage();
    return teams.find(team => team.id === id) || null;
  } catch (error) {
    console.error(`Error getting team ${id} from localStorage:`, error);
    return null;
  }
};

// Save or update a team
export const saveTeamToStorage = (team) => {
  try {
    const teams = getTeamsFromStorage();
    
    // If no ID provided, generate one
    if (!team.id) {
      team.id = Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
    }
    
    // Add timestamps
    if (!team.createdAt) {
      team.createdAt = new Date().toISOString();
    }
    team.updatedAt = new Date().toISOString();
    
    // Find existing team or add new one
    const existingTeamIndex = teams.findIndex(t => t.id === team.id);
    
    if (existingTeamIndex >= 0) {
      teams[existingTeamIndex] = team;
    } else {
      teams.push(team);
    }
    
    localStorage.setItem(TEAMS_KEY, JSON.stringify(teams));
    return team;
  } catch (error) {
    console.error('Error saving team to localStorage:', error);
    return null;
  }
};

// Delete a team
export const deleteTeamFromStorage = (id) => {
  try {
    const teams = getTeamsFromStorage();
    const updatedTeams = teams.filter(team => team.id !== id);
    
    localStorage.setItem(TEAMS_KEY, JSON.stringify(updatedTeams));
    return true;
  } catch (error) {
    console.error(`Error deleting team ${id} from localStorage:`, error);
    return false;
  }
};

// ==================== Battle History functions ====================

export const getBattleHistoryFromStorage = () => {
  try {
    console.log('Getting battle history from localStorage');
    const historyData = localStorage.getItem(BATTLE_HISTORY_KEY);
    
    if (!historyData) {
      console.log('No battle history found in localStorage');
      return [];
    }
    
    const parsedData = JSON.parse(historyData);
    
    if (!Array.isArray(parsedData)) {
      console.error('Battle history is not an array:', parsedData);
      return [];
    }
    
    // Ensure each battle has required fields
    const validatedData = parsedData.map(battle => {
      if (!battle.id) {
        battle.id = `battle-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      }
      
      if (!battle.timestamp && battle.date) {
        battle.timestamp = battle.date;
      } else if (!battle.timestamp) {
        battle.timestamp = new Date().toISOString();
      }
      
      return battle;
    });
    
    // Sort by date/timestamp (newest first)
    const sortedData = validatedData.sort((a, b) => {
      const dateA = new Date(a.timestamp || a.date || 0);
      const dateB = new Date(b.timestamp || b.date || 0);
      return dateB - dateA;
    });
    
    console.log(`Found ${sortedData.length} battles in history`);
    return sortedData;
  } catch (error) {
    console.error('Error getting battle history from localStorage:', error);
    return [];
  }
};

// Save a battle result to localStorage with enhanced validation
export const saveBattleToStorage = (battleData) => {
  try {
    if (!battleData) {
      console.error('No battle data provided');
      return false;
    }
    
    console.log('Saving battle to localStorage:', battleData);
    
    // Ensure the battle has an ID
    if (!battleData.id) {
      battleData.id = `battle-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
    
    // Ensure the battle has a timestamp
    if (!battleData.timestamp) {
      battleData.timestamp = new Date().toISOString();
    }
    
    // Ensure it has a date field too for backward compatibility
    if (!battleData.date) {
      battleData.date = battleData.timestamp;
    }
    
    // Make sure battle has a result
    if (!battleData.result) {
      battleData.result = 'unknown';
    }
    
    // Get existing battle history
    const existingHistory = getBattleHistoryFromStorage();
    
    // Check if this battle ID already exists
    const existingIndex = existingHistory.findIndex(battle => battle.id === battleData.id);
    
    // Update or add the battle
    if (existingIndex >= 0) {
      existingHistory[existingIndex] = battleData;
      console.log(`Updated existing battle with ID ${battleData.id}`);
    } else {
      existingHistory.unshift(battleData); // Add to the beginning (newest first)
      console.log(`Added new battle with ID ${battleData.id}`);
    }
    
    // Save updated history
    localStorage.setItem(BATTLE_HISTORY_KEY, JSON.stringify(existingHistory));
    console.log(`Saved battle history with ${existingHistory.length} entries`);
    
    return true;
  } catch (error) {
    console.error('Error saving battle to localStorage:', error);
    return false;
  }
};

// Delete a specific battle from battle history
export const deleteBattleFromStorage = (battleId) => {
  try {
    const battleHistory = getBattleHistoryFromStorage();
    const updatedHistory = battleHistory.filter(battle => battle.id !== battleId);
    
    localStorage.setItem(BATTLE_HISTORY_KEY, JSON.stringify(updatedHistory));
    console.log(`Battle ${battleId} deleted from history`);
    
    return true;
  } catch (error) {
    console.error(`Error deleting battle ${battleId} from localStorage:`, error);
    return false;
  }
};

// Clear entire battle history
export const clearBattleHistoryFromStorage = () => {
  try {
    localStorage.removeItem(BATTLE_HISTORY_KEY);
    console.log('Battle history cleared');
    return true;
  } catch (error) {
    console.error('Error clearing battle history:', error);
    return false;
  }
};