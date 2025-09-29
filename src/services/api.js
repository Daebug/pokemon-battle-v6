// api.js - This is where we make API calls to both PokeAPI and our local JSON Server

const BASE_URL = 'https://pokeapi.co/api/v2';
const JSON_SERVER_URL = 'http://localhost:3000';

// Cache to store Pokemon data and reduce API calls
const cache = new Map();

// Fetch data from PokeAPI with caching
async function fetchFromAPI(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  
  // Check if data is cached
  if (cache.has(url) && !options.skipCache) {
    return cache.get(url);
  }
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      timeout: options.timeout || 10000, // 10 second timeout by default
    });
    
    if (!response.ok) {
      throw new Error(`PokeAPI Error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    // Store data in cache
    if (!options.skipCache) {
      cache.set(url, data);
    }
    return data;
  } catch (error) {
    console.error(`Failed to fetch from ${url}:`, error);
    throw error;
  }
}

// Get paginated list of Pokemon
export async function getPokemonList(limit = 20, offset = 0) {
  return fetchFromAPI(`/pokemon?limit=${limit}&offset=${offset}`);
}

// Get detailed Pokemon data
export async function getPokemonDetails(idOrName) {
  if (!idOrName) {
    throw new Error('Pokemon ID or name is required');
  }
  
  // Normalize the ID or name (lowercase for names, trimmed)
  const normalizedIdOrName = isNaN(idOrName) 
    ? String(idOrName).toLowerCase().trim() 
    : idOrName;
  
  try {
    return await fetchFromAPI(`/pokemon/${normalizedIdOrName}`);
  } catch (error) {
    console.error(`Failed to get Pokemon details for ${idOrName}:`, error);
    throw error;
  }
}

// Get Pokemon species data
export async function getPokemonSpecies(idOrName) {
  if (!idOrName) {
    throw new Error('Pokemon ID or name is required');
  }
  
  try {
    return await fetchFromAPI(`/pokemon-species/${idOrName}`);
  } catch (error) {
    console.error(`Failed to get Pokemon species for ${idOrName}:`, error);
    throw error;
  }
}

// Get evolution chain data
export async function getEvolutionChain(url) {
  if (!url) {
    throw new Error('Evolution chain URL is required');
  }
  
  try {
    // Extract the ID from the full URL
    const id = url.split('/').filter(Boolean).pop();
    return await fetchFromAPI(`/evolution-chain/${id}`);
  } catch (error) {
    console.error(`Failed to get evolution chain:`, error);
    throw error;
  }
}

// Get type effectiveness data
export async function getTypeData(type) {
  if (!type) {
    throw new Error('Type is required');
  }
  
  try {
    return await fetchFromAPI(`/type/${type.toLowerCase()}`);
  } catch (error) {
    console.error(`Failed to get type data for ${type}:`, error);
    throw error;
  }
}

/**
 * Generic function to handle JSON Server API calls with improved error handling
 * @param {string} endpoint - The endpoint to call, e.g., '/favorites'
 * @param {string} method - HTTP method: 'GET', 'POST', 'PUT', 'DELETE'
 * @param {object} body - Body to send with POST/PUT requests
 * @returns {Promise<any>} - Response data or boolean for DELETE
 */
async function callJSONServer(endpoint, method = 'GET', body = null) {
    const url = `${JSON_SERVER_URL}${endpoint}`;
    
    try {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };
      
      if (body && (method === 'POST' || method === 'PUT')) {
        options.body = JSON.stringify(body);
      }
      
      console.log(`Making ${method} request to ${url}`);
      const response = await fetch(url, options);
      
      // Check if response is ok (status in the range 200-299)
      if (!response.ok) {
        console.error(`Server error for ${method} ${url}: ${response.status} ${response.statusText}`);
        
        // For 404 errors when deleting, if we're trying to delete something that's not there,
        // we can consider this a success case
        if (method === 'DELETE' && response.status === 404) {
          console.warn('Resource not found, but considering deletion successful');
          return true;
        }
        
        throw new Error(`Server Error: ${response.status} ${response.statusText}`);
      }
      
      // For DELETE requests, return true to indicate success
      if (method === 'DELETE') {
        return true;
      }
      
      // For other methods, parse and return the JSON response
      return await response.json();
    } catch (error) {
      console.error(`Failed ${method} request to ${url}:`, error);
      throw error;
    }
}

/**
 * Get all favorites
 * @returns {Promise<Array>} Array of favorite Pokémon
 */
export async function getFavorites() {
  try {
    console.log('Fetching favorites from JSON Server');
    const response = await fetch(`${JSON_SERVER_URL}/favorites`);
    
    if (!response.ok) {
      const errorText = `Failed to fetch favorites: ${response.status} ${response.statusText}`;
      console.error(errorText);
      throw new Error(errorText);
    }
    
    const data = await response.json();
    console.log('Retrieved favorites from server:', data);
    
    if (!Array.isArray(data)) {
      console.error('Favorites data is not an array:', data);
      return [];
    }
    
    return data;
  } catch (error) {
    console.error('Failed to fetch favorites:', error);
    throw error; // Re-throw to let the caller handle the error
  }
}
  
/**
 * Add a Pokémon to favorites
 * @param {Object} pokemon - The Pokémon data to add to favorites
 * @returns {Promise<Object>} The newly added favorite
 */
export async function addFavorite(pokemon) {
  if (!pokemon || !pokemon.id) {
    throw new Error('Invalid Pokemon data for adding to favorites');
  }
  
  try {
    // Ensure ID is a number (json-server typically expects numeric IDs)
    const pokemonId = Number(pokemon.id);
    
    // Prepare the data with only necessary fields
    const favoriteData = {
      id: pokemonId,
      name: pokemon.name,
      sprite: pokemon.sprites?.front_default || pokemon.sprite,
      types: pokemon.types,
      addedAt: new Date().toISOString(),
    };
    
    console.log('Adding favorite to JSON Server:', favoriteData);
    const response = await fetch(`${JSON_SERVER_URL}/favorites`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(favoriteData)
    });
    
    if (!response.ok) {
      throw new Error(`Server Error: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('Server returned from add favorite:', result);
    return result;
  } catch (error) {
    console.error('Failed to add favorite:', error);
    throw error;
  }
}
  
/**
 * Remove a Pokémon from favorites
 * @param {number} idToRemove - The ID of the Pokémon to remove from favorites
 * @returns {Promise<boolean>} True if removal was successful
 */
export async function removeFavorite(idToRemove) {
  if (!idToRemove) {
    throw new Error('Pokemon ID is required for removing from favorites');
  }
  
  try {
    // Convert to number to ensure consistent handling
    const pokemonId = Number(idToRemove);
    
    console.log(`Removing favorite with ID ${pokemonId} from JSON Server`);
    
    // Make a direct DELETE request to the JSON Server with the numeric ID
    const response = await fetch(`${JSON_SERVER_URL}/favorites/${pokemonId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      console.log(`Successfully deleted favorite with ID ${pokemonId}`);
      return true;
    }
    
    // Handle 404 as success (already removed)
    if (response.status === 404) {
      console.log(`Favorite with ID ${pokemonId} not found (already removed)`);
      return true;
    }
    
    // Try fetching all favorites to find the exact ID format in the database
    console.log('Direct deletion failed, trying to fetch all favorites to find correct ID format...');
    const getAllResponse = await fetch(`${JSON_SERVER_URL}/favorites`);
    if (getAllResponse.ok) {
      const allFavorites = await getAllResponse.json();
      const favoriteToDelete = allFavorites.find(fav => Number(fav.id) === pokemonId);
      
      if (favoriteToDelete) {
        console.log(`Found favorite with ID ${favoriteToDelete.id}, attempting deletion with exact ID format`);
        const exactIdResponse = await fetch(`${JSON_SERVER_URL}/favorites/${favoriteToDelete.id}`, {
          method: 'DELETE'
        });
        
        if (exactIdResponse.ok) {
          console.log(`Successfully deleted favorite with exact ID format ${favoriteToDelete.id}`);
          return true;
        }
      } else {
        console.log(`No favorite found with ID ${pokemonId} - already removed`);
        return true; // Consider it a success if the favorite is not found
      }
    }
    
    console.error(`Failed to delete favorite: ${response.status} ${response.statusText}`);
    throw new Error(`Failed to delete favorite: ${response.status} ${response.statusText}`);
    
  } catch (error) {
    console.error(`Failed to remove favorite with ID ${idToRemove}:`, error);
    throw error;
  }
}

// JSON Server API functions for teams
export async function getTeams() {
  try {
    return await callJSONServer('/teams');
  } catch (error) {
    console.error('Failed to fetch teams:', error);
    return [];
  }
}

export async function getTeam(id) {
  if (!id) {
    throw new Error('Team ID is required');
  }
  
  try {
    return await callJSONServer(`/teams/${id}`);
  } catch (error) {
    console.error(`Failed to fetch team ${id}:`, error);
    throw error;
  }
}

export async function createTeam(team) {
  if (!team || !team.name) {
    throw new Error('Team name is required');
  }
  
  try {
    return await callJSONServer('/teams', 'POST', {
      ...team,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Failed to create team:', error);
    throw error;
  }
}

export async function updateTeam(id, team) {
  if (!id || !team) {
    throw new Error('Team ID and data are required');
  }
  
  try {
    return await callJSONServer(`/teams/${id}`, 'PUT', {
      ...team,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error(`Failed to update team ${id}:`, error);
    throw error;
  }
}

export async function deleteTeam(id) {
  if (!id) {
    throw new Error('Team ID is required');
  }
  
  try {
    return await callJSONServer(`/teams/${id}`, 'DELETE');
  } catch (error) {
    console.error(`Failed to delete team ${id}:`, error);
    throw error;
  }
}

// JSON Server API functions for battle history - FIXED TO PROPERLY FETCH AND DELETE FROM DB
export async function getBattleHistory() {
  try {
    console.log('Fetching battle history from JSON Server');
    const response = await fetch(`${JSON_SERVER_URL}/battles`);
    
    if (!response.ok) {
      console.error(`Failed to fetch battle history: ${response.status} ${response.statusText}`);
      throw new Error(`Server error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    if (!Array.isArray(data)) {
      console.error('Battles data is not an array:', data);
      return [];
    }
    
    // Sort by date/timestamp (newest first)
    const sortedData = [...data].sort((a, b) => {
      const dateA = new Date(a.timestamp || a.date || 0);
      const dateB = new Date(b.timestamp || b.date || 0);
      return dateB - dateA;
    });
    
    console.log(`Retrieved ${sortedData.length} battles from server`);
    return sortedData;
  } catch (error) {
    console.error('Failed to fetch battle history:', error);
    throw error; // Re-throw to let the caller handle the error
  }
}

export async function saveBattleResult(battleData) {
  if (!battleData) {
    throw new Error('Battle data is required');
  }
  
  try {
    console.log('Saving battle result to JSON Server:', battleData);
    
    // Ensure the battle has an ID and timestamp
    if (!battleData.id) {
      battleData.id = `battle-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
    
    if (!battleData.timestamp) {
      battleData.timestamp = new Date().toISOString();
    }
    
    // Make the POST request to add the battle to the history
    const response = await fetch(`${JSON_SERVER_URL}/battles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(battleData)
    });
    
    if (!response.ok) {
      throw new Error(`Server Error: ${response.status} ${response.statusText}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to save battle result:', error);
    throw error;
  }
}

// Delete a specific battle result
export async function deleteBattleResult(battleId) {
  try {
    console.log(`Deleting battle ${battleId} from JSON Server`);
    // Direct deletion using fetch
    const response = await fetch(`${JSON_SERVER_URL}/battles/${battleId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('Delete battle response:', {
      status: response.status,
      statusText: response.statusText
    });
    
    // Handle successful deletion or 404 (not found) as success
    if (response.ok || response.status === 404) {
      return true;
    }
    
    // If direct deletion failed, log details and return false
    console.error(`Failed to delete battle: ${response.status} ${response.statusText}`);
    return false;
  } catch (error) {
    console.error(`Failed to delete battle ${battleId}:`, error);
    throw error;
  }
}

// Clear entire battle history
export async function clearBattleHistory() {
  try {
    // Fetch current battles
    const response = await fetch(`${JSON_SERVER_URL}/battles`);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch battles: ${response.status} ${response.statusText}`);
    }
    
    const battles = await response.json();
    console.log(`Clearing ${battles.length} battles from history`);
    
    if (battles.length === 0) {
      console.log('No battles to clear');
      return true;
    }
    
    // Delete each battle individually
    const deletePromises = battles.map(battle => 
      fetch(`${JSON_SERVER_URL}/battles/${battle.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      })
    );
    
    // Wait for all deletion promises
    const deleteResults = await Promise.all(deletePromises);
    
    // Check if all deletions were successful
    const allSuccessful = deleteResults.every(r => r.ok || r.status === 404);
    
    if (!allSuccessful) {
      console.error('Some battles could not be deleted', 
        deleteResults.map(r => ({status: r.status, statusText: r.statusText})));
    }
    
    return allSuccessful;
  } catch (error) {
    console.error('Failed to clear battle history:', error);
    throw error;
  }
}

// Clear cache - useful for testing or when data needs to be refreshed
export function clearCache() {
  cache.clear();
  return true;
}

/**
 * Search for Pokemon by partial name or type
 * @param {string} searchTerm - The search term to match against Pokemon names
 * @param {string} type - Optional type filter
 * @param {number} limit - Maximum number of results to return
 * @returns {Promise<Array>} - Array of Pokemon matching the search criteria
 */
export async function searchPokemon(searchTerm = '', type = '', limit = 100) {
    try {
      // Step 1: Get a list of Pokemon to search through
      const pokemonList = await getPokemonList(limit, 0);
      
      // Step 2: Prepare filtering functions
      const matchesSearchTerm = (pokemon) => {
        if (!searchTerm) return true;
        return pokemon.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
               pokemon.id.toString().includes(searchTerm);
      };
      
      // Step 3: Fetch details for each Pokemon and filter
      const results = [];
      const promises = pokemonList.results.map(async (basicPokemon) => {
        try {
          // Check if it might match the search term before fetching details
          if (searchTerm && !basicPokemon.name.toLowerCase().includes(searchTerm.toLowerCase())) {
            return null; // Skip this Pokemon if name doesn't match
          }
          
          const pokemon = await getPokemonDetails(basicPokemon.name);
          
          // Check type filter
          if (type && !pokemon.types.some(t => t.type.name.toLowerCase() === type.toLowerCase())) {
            return null; // Skip this Pokemon if type doesn't match
          }
          
          // Final search term check on the full data
          if (!matchesSearchTerm(pokemon)) {
            return null;
          }
          
          return pokemon;
        } catch (error) {
          console.error(`Error fetching details for ${basicPokemon.name}:`, error);
          return null;
        }
      });
      
      const resolved = await Promise.all(promises);
      return resolved.filter(pokemon => pokemon !== null);
    } catch (error) {
      console.error('Search failed:', error);
      throw error;
    }
  }
  
  /**
   * Try to directly fetch a specific Pokemon by exact name or ID
   * @param {string|number} nameOrId - The exact name or ID of the Pokemon
   * @returns {Promise<Object|null>} - The Pokemon object or null if not found
   */
  export async function getExactPokemon(nameOrId) {
    try {
      return await getPokemonDetails(nameOrId);
    } catch (error) {
      console.error(`No exact match found for ${nameOrId}:`, error);
      return null;
    }
  }
  
  /**
   * Get Pokemon by type
   * @param {string} type - The type to filter by
   * @param {number} limit - Maximum number of results to return
   * @returns {Promise<Array>} - Array of Pokemon of the specified type
   */
  export async function getPokemonByType(type, limit = 50) {
    try {
      // Get all Pokemon of the specified type
      const typeData = await getTypeData(type);
      const pokemonOfType = typeData.pokemon.slice(0, limit);
      
      // Fetch details for each Pokemon
      const promises = pokemonOfType.map(async (entry) => {
        try {
          return await getPokemonDetails(entry.pokemon.name);
        } catch (error) {
          console.error(`Error fetching details for ${entry.pokemon.name}:`, error);
          return null;
        }
      });
      
      const resolved = await Promise.all(promises);
      return resolved.filter(pokemon => pokemon !== null);
    } catch (error) {
      console.error(`Failed to get Pokemon of type ${type}:`, error);
      throw error;
    }
  }

/**
 * Get filtered and paginated Pokémon list
 * @param {string} searchTerm - Search term for name or ID
 * @param {string} type - Type filter
 * @param {number} page - Current page number (1-based)
 * @param {number} limit - Items per page
 * @returns {Promise<Object>} - Paginated results with count, next, previous, and results
 */
export async function getFilteredPokemonList(searchTerm = '', type = '', page = 1, limit = 20) {
    try {
      const offset = (page - 1) * limit;
      
      // If no filters, use standard pagination
      if (!searchTerm && !type) {
        return await getPokemonList(limit, offset);
      }
      
      // For filtered results, we need a different approach
      let resultCount = 0;
      let filteredResults = [];
      
      // If filtering by type only, use the type endpoint
      if (type && !searchTerm) {
        const typeData = await getTypeData(type);
        resultCount = typeData.pokemon.length;
        
        // Paginate the type results
        const paginatedPokemon = typeData.pokemon
          .slice(offset, offset + limit)
          .map(entry => entry.pokemon);
        
        // Fetch full details for each Pokémon
        const pokemonPromises = paginatedPokemon.map(async pokemon => {
          try {
            return await getPokemonDetails(pokemon.name);
          } catch (error) {
            console.error(`Error fetching details for ${pokemon.name}:`, error);
            return null;
          }
        });
        
        filteredResults = (await Promise.all(pokemonPromises)).filter(p => p !== null);
      } 
      // If searching by name/ID (with or without type filter)
      else {
        // Strategy for name search: Use API's list with larger limit, then filter
        let allPokemon = [];
        
        // Get a larger batch to handle filtering and pagination
        const fetchSize = limit * 10; // Fetch enough to have meaningful results after filtering
        
        // Fetch a large batch of Pokemon (we'll need to make multiple API calls for a full search)
        const initialList = await getPokemonList(fetchSize, 0); // Start from the beginning
        
        // For very large databases, we might need to make multiple calls to get a good sample
        // but for simplicity, we'll use what we get in the first call
        
        // If searching, do an initial client-side filter to reduce API calls
        let potentialMatches = initialList.results;
        if (searchTerm) {
          potentialMatches = initialList.results.filter(pokemon => 
            pokemon.name.includes(searchTerm.toLowerCase()) ||
            pokemon.url.split('/').filter(Boolean).pop().includes(searchTerm)
          );
        }
        
        // Limit to a reasonable number of potentials to keep API calls manageable
        potentialMatches = potentialMatches.slice(0, limit * 5);
        
        // Fetch details for the potential matches
        const detailsPromises = potentialMatches.map(async pokemon => {
          try {
            const details = await getPokemonDetails(pokemon.name);
            
            // Apply name/ID filter more precisely
            if (searchTerm && 
                !details.name.toLowerCase().includes(searchTerm.toLowerCase()) && 
                !details.id.toString().includes(searchTerm)) {
              return null;
            }
            
            // Apply type filter if needed
            if (type && !details.types.some(t => t.type.name.toLowerCase() === type.toLowerCase())) {
              return null;
            }
            
            return details;
          } catch (error) {
            return null;
          }
        });
        
        const allFiltered = (await Promise.all(detailsPromises)).filter(p => p !== null);
        resultCount = allFiltered.length;
        
        // Apply pagination to filtered results
        filteredResults = allFiltered.slice(offset, offset + limit);
        
        // If we got fewer results than expected, the total count might be underestimated
        if (allFiltered.length < potentialMatches.length) {
          // We likely filtered out many results, so this is close to the total
          resultCount = allFiltered.length;
        } else {
          // We might have more results in the full database
          // Estimate based on the ratio of matches to potential matches
          const matchRatio = allFiltered.length / potentialMatches.length;
          resultCount = Math.ceil(initialList.count * matchRatio);
        }
      }
      
      // Return in the same format as getPokemonList for consistency
      return {
        count: resultCount,
        next: offset + limit < resultCount ? `?offset=${offset + limit}&limit=${limit}` : null,
        previous: offset > 0 ? `?offset=${Math.max(0, offset - limit)}&limit=${limit}` : null,
        results: filteredResults
      };
    } catch (error) {
      console.error('Filtered Pokémon search failed:', error);
      throw error;
    }
  }