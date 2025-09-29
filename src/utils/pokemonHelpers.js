/**
 * Normalizes a Pokemon object to ensure it has all required properties
 * This helps avoid errors when Pokemon come from different sources (API vs localStorage)
 * @param {Object} pokemon - The Pokemon object to normalize
 * @returns {Object} - Normalized Pokemon object
 */
export const normalizePokemon = (pokemon) => {
    if (!pokemon) return null;
    
    // Create a deep copy to avoid modifying the original
    const normalizedPokemon = { ...pokemon };
    
    // Ensure name exists
    normalizedPokemon.name = normalizedPokemon.name || 'Unknown Pokemon';
    
    // Ensure id exists
    normalizedPokemon.id = normalizedPokemon.id || Math.floor(Math.random() * 10000);
    
    // Ensure sprite exists (front_default or sprite)
    normalizedPokemon.sprite = normalizedPokemon.sprite || 
      (normalizedPokemon.sprites && normalizedPokemon.sprites.front_default) || 
      `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${normalizedPokemon.id}.png`;
    
    // Ensure sprites object exists
    if (!normalizedPokemon.sprites) {
      normalizedPokemon.sprites = {
        front_default: normalizedPokemon.sprite,
        back_default: normalizedPokemon.sprite.replace(/\.png$/, '_back.png'),
        front_shiny: normalizedPokemon.sprite.replace(/\.png$/, '_shiny.png'),
      };
    }
    
    // Ensure types array exists and is properly formatted
    if (!normalizedPokemon.types || !Array.isArray(normalizedPokemon.types) || normalizedPokemon.types.length === 0) {
      // Default to normal type if none provided
      normalizedPokemon.types = [
        {
          slot: 1,
          type: {
            name: 'normal',
            url: 'https://pokeapi.co/api/v2/type/1/'
          }
        }
      ];
    } else {
      // Normalize each type to ensure the correct structure
      normalizedPokemon.types = normalizedPokemon.types.map((type, index) => {
        if (typeof type === 'string') {
          return {
            slot: index + 1,
            type: {
              name: type,
              url: `https://pokeapi.co/api/v2/type/${type}/`
            }
          };
        } else if (type.name) {
          // If it's {name: 'type-name'} format
          return {
            slot: index + 1,
            type: {
              name: type.name,
              url: `https://pokeapi.co/api/v2/type/${type.name}/`
            }
          };
        } else if (type.type) {
          // Already in correct format, just ensure URL exists
          if (!type.type.url) {
            type.type.url = `https://pokeapi.co/api/v2/type/${type.type.name}/`;
          }
          if (!type.slot) {
            type.slot = index + 1;
          }
          return type;
        }
        
        // Default fallback
        return {
          slot: index + 1,
          type: {
            name: 'normal',
            url: 'https://pokeapi.co/api/v2/type/1/'
          }
        };
      });
    }
    
    // Ensure stats array exists
    if (!normalizedPokemon.stats || !Array.isArray(normalizedPokemon.stats)) {
      // Create default stats if none exist
      normalizedPokemon.stats = [
        {
          base_stat: 100,
          effort: 0,
          stat: { name: 'hp', url: 'https://pokeapi.co/api/v2/stat/1/' }
        },
        {
          base_stat: 50,
          effort: 0,
          stat: { name: 'attack', url: 'https://pokeapi.co/api/v2/stat/2/' }
        },
        {
          base_stat: 50,
          effort: 0,
          stat: { name: 'defense', url: 'https://pokeapi.co/api/v2/stat/3/' }
        },
        {
          base_stat: 50,
          effort: 0,
          stat: { name: 'special-attack', url: 'https://pokeapi.co/api/v2/stat/4/' }
        },
        {
          base_stat: 50,
          effort: 0,
          stat: { name: 'special-defense', url: 'https://pokeapi.co/api/v2/stat/5/' }
        },
        {
          base_stat: 50,
          effort: 0,
          stat: { name: 'speed', url: 'https://pokeapi.co/api/v2/stat/6/' }
        }
      ];
    } else {
      // Ensure each stat has the correct structure
      normalizedPokemon.stats = normalizedPokemon.stats.map(stat => {
        if (!stat.stat || typeof stat.stat !== 'object') {
          // If stat is malformed, create a default one
          return {
            base_stat: stat.base_stat || 50,
            effort: 0,
            stat: { name: 'hp', url: 'https://pokeapi.co/api/v2/stat/1/' }
          };
        }
        return stat;
      });
      
      // Ensure all required stats exist
      const requiredStats = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
      const existingStatNames = normalizedPokemon.stats.map(stat => stat.stat.name);
      
      requiredStats.forEach((statName, index) => {
        if (!existingStatNames.includes(statName)) {
          normalizedPokemon.stats.push({
            base_stat: statName === 'hp' ? 100 : 50,
            effort: 0,
            stat: { name: statName, url: `https://pokeapi.co/api/v2/stat/${index + 1}/` }
          });
        }
      });
    }
    
    // Ensure moves array exists
    if (!normalizedPokemon.moves || !Array.isArray(normalizedPokemon.moves)) {
      const defaultType = normalizedPokemon.types[0].type.name;
      normalizedPokemon.moves = [
        {
          move: {
            name: 'tackle',
            url: 'https://pokeapi.co/api/v2/move/33/',
            type: { name: 'normal' },
            damage_class: { name: 'physical' },
            power: 40,
            accuracy: 100
          }
        },
        {
          move: {
            name: `${defaultType} attack`,
            url: `https://pokeapi.co/api/v2/move/${defaultType === 'normal' ? 'tackle' : defaultType + '-attack'}`,
            type: { name: defaultType },
            damage_class: { name: 'physical' },
            power: 70,
            accuracy: 95
          }
        }
      ];
    }
    
    // Ensure level exists
    normalizedPokemon.level = normalizedPokemon.level || 50;
    
    // Ensure abilities array exists
    if (!normalizedPokemon.abilities || !Array.isArray(normalizedPokemon.abilities)) {
      normalizedPokemon.abilities = [
        {
          ability: {
            name: 'default-ability',
            url: 'https://pokeapi.co/api/v2/ability/1/'
          },
          is_hidden: false,
          slot: 1
        }
      ];
    }
    
    return normalizedPokemon;
  };
  
  /**
   * Safely extracts a value from a nested object, avoiding "cannot read property of undefined" errors
   * @param {Object} obj - The object to extract from
   * @param {string} path - Dot notation path to the desired property
   * @param {*} defaultValue - Value to return if path doesn't exist
   * @returns {*} - The found value or defaultValue
   */
  export const safelyGetNestedValue = (obj, path, defaultValue = null) => {
    if (!obj || !path) return defaultValue;
    
    const keys = path.split('.');
    let result = obj;
    
    for (const key of keys) {
      if (result === undefined || result === null || typeof result !== 'object') {
        return defaultValue;
      }
      result = result[key];
    }
    
    return result !== undefined ? result : defaultValue;
  };
  
  /**
   * Gets a Pokemon's HP stat in a safe manner
   * @param {Object} pokemon - The Pokemon object
   * @returns {number} - The HP stat value or 100 as default
   */
  export const getPokemonHpStat = (pokemon) => {
    if (!pokemon) return 100;
    
    try {
      if (!pokemon.stats || !Array.isArray(pokemon.stats)) return 100;
      
      const hpStat = pokemon.stats.find(stat => stat && stat.stat && stat.stat.name === 'hp');
      return hpStat && typeof hpStat.base_stat === 'number' ? hpStat.base_stat : 100;
    } catch (error) {
      console.error('Error getting HP stat:', error);
      return 100;
    }
  };