// Consolidated type effectiveness chart based on Pokémon mechanics
const TYPE_CHART = {
  normal: {
    weaknesses: ['fighting'],
    resistances: [],
    immunities: ['ghost']
  },
  fire: {
    weaknesses: ['water', 'ground', 'rock'],
    resistances: ['fire', 'grass', 'ice', 'bug', 'steel', 'fairy'],
    immunities: []
  },
  water: {
    weaknesses: ['electric', 'grass'],
    resistances: ['fire', 'water', 'ice', 'steel'],
    immunities: []
  },
  electric: {
    weaknesses: ['ground'],
    resistances: ['electric', 'flying', 'steel'],
    immunities: []
  },
  grass: {
    weaknesses: ['fire', 'ice', 'poison', 'flying', 'bug'],
    resistances: ['water', 'electric', 'grass', 'ground'],
    immunities: []
  },
  ice: {
    weaknesses: ['fire', 'fighting', 'rock', 'steel'],
    resistances: ['ice'],
    immunities: []
  },
  fighting: {
    weaknesses: ['flying', 'psychic', 'fairy'],
    resistances: ['bug', 'rock', 'dark'],
    immunities: []
  },
  poison: {
    weaknesses: ['ground', 'psychic'],
    resistances: ['grass', 'fighting', 'poison', 'bug', 'fairy'],
    immunities: []
  },
  ground: {
    weaknesses: ['water', 'grass', 'ice'],
    resistances: ['poison', 'rock'],
    immunities: ['electric']
  },
  flying: {
    weaknesses: ['electric', 'ice', 'rock'],
    resistances: ['grass', 'fighting', 'bug'],
    immunities: ['ground']
  },
  psychic: {
    weaknesses: ['bug', 'ghost', 'dark'],
    resistances: ['fighting', 'psychic'],
    immunities: []
  },
  bug: {
    weaknesses: ['fire', 'flying', 'rock'],
    resistances: ['grass', 'fighting', 'ground'],
    immunities: []
  },
  rock: {
    weaknesses: ['water', 'grass', 'fighting', 'ground', 'steel'],
    resistances: ['normal', 'fire', 'poison', 'flying'],
    immunities: []
  },
  ghost: {
    weaknesses: ['ghost', 'dark'],
    resistances: ['poison', 'bug'],
    immunities: ['normal', 'fighting']
  },
  dragon: {
    weaknesses: ['ice', 'dragon', 'fairy'],
    resistances: ['fire', 'water', 'electric', 'grass'],
    immunities: []
  },
  dark: {
    weaknesses: ['fighting', 'bug', 'fairy'],
    resistances: ['ghost', 'dark'],
    immunities: ['psychic']
  },
  steel: {
    weaknesses: ['fire', 'fighting', 'ground'],
    resistances: ['normal', 'grass', 'ice', 'flying', 'psychic', 'bug', 'rock', 'dragon', 'steel', 'fairy'],
    immunities: ['poison']
  },
  fairy: {
    weaknesses: ['poison', 'steel'],
    resistances: ['fighting', 'bug', 'dark'],
    immunities: ['dragon']
  }
};

/**
 * Safely extracts type name from a type object or string
 * @param {Object|string} type - The type to extract name from
 * @returns {string} The type name
 */
const getTypeName = (type) => {
  if (!type) return 'normal'; // Default to normal if no type provided
  
  if (typeof type === 'string') return type.toLowerCase();
  if (type.type && type.type.name) return type.type.name.toLowerCase();
  if (type.name) return type.name.toLowerCase();
  
  return 'normal'; // Default as fallback
};

/**
 * Extract types from a Pokemon object, handling different data structures
 * @param {Object} pokemon - Pokemon object
 * @returns {Array} Array of type names as strings
 */
export const extractTypes = (pokemon) => {
  if (!pokemon || !pokemon.types) return ['normal'];
  
  return pokemon.types.map(type => getTypeName(type));
};

/**
 * Calculate type effectiveness multiplier based on move type vs defender types
 * @param {string} moveType - The type of the attacking move
 * @param {Array} defenderTypes - Array of defender's types
 * @returns {number} Damage multiplier (0, 0.25, 0.5, 1, 2, or 4)
 */
export const calculateTypeEffectiveness = (moveType, defenderTypes) => {
  if (!moveType) return 1;
  
  const moveLower = typeof moveType === 'string' ? moveType.toLowerCase() : 'normal';
  let multiplier = 1;
  
  // Convert types to an array of strings if needed
  const types = Array.isArray(defenderTypes) 
    ? defenderTypes.map(type => getTypeName(type))
    : [getTypeName(defenderTypes)];
  
  for (const defenderType of types) {
    // Skip if defender type is not valid
    if (!TYPE_CHART[defenderType]) continue;
    
    const { weaknesses, resistances, immunities } = TYPE_CHART[defenderType];
    
    // Check for immunity
    if (immunities.includes(moveLower)) {
      return 0; // Immune to the attack
    }
    
    // Check for weakness
    if (weaknesses.includes(moveLower)) {
      multiplier *= 2;
    }
    
    // Check for resistance
    if (resistances.includes(moveLower)) {
      multiplier *= 0.5;
    }
  }
  
  return multiplier;
};

/**
 * Calculate damage for a move
 * @param {Object} attacker - Attacking Pokemon
 * @param {Object} defender - Defending Pokemon
 * @param {Object} move - Move being used
 * @param {boolean} isCritical - Whether the hit is critical
 * @returns {Object} Damage calculation result
 */
export const calculateMoveDamage = (attacker, defender, move, isCritical = false) => {
  // Ensure all required objects exist
  if (!attacker || !defender || !move) {
    return {
      damage: 1,
      effectiveness: 'normal',
      critical: false,
      message: `Attack missed!`
    };
  }
  
  // Extract defender types
  const defenderTypes = extractTypes(defender);
  
  // Get move type with fallback
  const moveType = move?.type?.name || 
                   (typeof move?.type === 'string' ? move.type : 'normal');
  
  // Calculate type effectiveness
  const typeEffectiveness = calculateTypeEffectiveness(moveType, defenderTypes);
  
  // No damage if immune
  if (typeEffectiveness === 0) {
    return {
      damage: 0,
      effectiveness: 'immune',
      critical: false,
      message: `${defender.name} is immune to ${moveType}-type moves!`
    };
  }
  
  // Base power from move
  let power = move.power || 40; // Default power if none is provided
  
  // Safe access to stats with fallbacks
  const getStatValue = (pokemon, statName, defaultValue = 50) => {
    if (!pokemon.stats) return defaultValue;
    
    const stat = pokemon.stats.find(s => s.stat?.name === statName);
    return stat?.base_stat || defaultValue;
  };
  
  // Attack and defense stats based on move category (physical/special)
  let attackStat, defenseStat;
  
  const damageClass = move.damage_class?.name || 'physical';
  
  if (damageClass === 'physical') {
    attackStat = getStatValue(attacker, 'attack');
    defenseStat = getStatValue(defender, 'defense');
  } else {
    // Default to special for status moves or if unspecified
    attackStat = getStatValue(attacker, 'special-attack');
    defenseStat = getStatValue(defender, 'special-defense');
  }
  
  // Get Pokemon level with fallback
  const attackerLevel = attacker.level || 50;
  
  // Critical hit bonus
  const criticalMultiplier = isCritical ? 1.5 : 1;
  
  // Same-type attack bonus (STAB)
  const attackerTypes = extractTypes(attacker);
  const stabMultiplier = attackerTypes.includes(moveType) ? 1.5 : 1;
  
  // Random factor (between 0.85 and 1.0)
  const randomFactor = 0.85 + Math.random() * 0.15;
  
  // Calculate final damage using a simplified formula
  let damage = Math.floor(
    ((2 * attackerLevel / 5 + 2) * power * (attackStat / defenseStat) / 50 + 2) 
    * typeEffectiveness 
    * stabMultiplier 
    * criticalMultiplier 
    * randomFactor
  );
  
  // Ensure minimum damage
  damage = Math.max(1, damage);
  
  // Determine effectiveness message
  let effectiveness = 'normal';
  if (typeEffectiveness > 1) {
    effectiveness = 'super';
  } else if (typeEffectiveness < 1) {
    effectiveness = 'not-very';
  }
  
  // Generate message
  let message = `${attacker.name} used ${move.name}!`;
  
  if (isCritical) {
    message += " Critical hit!";
  }
  
  if (effectiveness === 'super') {
    message += " It's super effective!";
  } else if (effectiveness === 'not-very') {
    message += " It's not very effective...";
  } else if (effectiveness === 'immune') {
    message += " It has no effect...";
  }
  
  return {
    damage,
    effectiveness,
    critical: isCritical,
    message
  };
};

/**
 * Determine if a move is a critical hit
 * @param {number} pokemonSpeed - Speed stat of the attacking Pokemon
 * @returns {boolean} Whether the hit is critical
 */
export const isCriticalHit = (pokemonSpeed = 50) => {
  // Base critical hit rate is ~6.25%
  // Higher speed slightly increases chance (simplified)
  const baseRate = 0.0625;
  const speedBonus = Math.min(0.0375, pokemonSpeed / 512);
  
  return Math.random() < (baseRate + speedBonus);
};

/**
 * Choose a random move for AI
 * @param {Array} moves - Array of available moves
 * @returns {Object} The selected move
 */
export const getRandomMove = (moves) => {
  if (!moves || !Array.isArray(moves) || moves.length === 0) {
    // Return a default move if no moves available
    return {
      name: "tackle",
      type: { name: 'normal' },
      damage_class: { name: 'physical' },
      power: 40,
      accuracy: 100
    };
  }
  
  const randomIndex = Math.floor(Math.random() * moves.length);
  const selectedMove = moves[randomIndex];
  
  // Handle both move objects and move references
  return selectedMove.move || selectedMove;
};

/**
 * Calculate which Pokémon goes first based on speed stats
 * @param {Object} pokemon1 - First Pokemon
 * @param {Object} pokemon2 - Second Pokemon
 * @returns {number} 0 if pokemon1 goes first, 1 if pokemon2 goes first
 */
export const determineFirstAttacker = (pokemon1, pokemon2) => {
  if (!pokemon1 || !pokemon2) return 0;
  
  const getSpeed = (pokemon) => {
    if (!pokemon.stats) return 50;
    const speedStat = pokemon.stats.find(stat => stat.stat?.name === 'speed');
    return speedStat?.base_stat || 50;
  };
  
  const speed1 = getSpeed(pokemon1);
  const speed2 = getSpeed(pokemon2);
  
  // Add slight randomness (speed tie breaker)
  const adjustedSpeed1 = speed1 * (0.95 + Math.random() * 0.1);
  const adjustedSpeed2 = speed2 * (0.95 + Math.random() * 0.1);
  
  return adjustedSpeed1 >= adjustedSpeed2 ? 0 : 1; // 0 for pokemon1, 1 for pokemon2
};

/**
 * Get AI move with simple strategy
 * @param {Object} pokemon - AI's Pokemon
 * @param {Object} opponentPokemon - Player's Pokemon
 * @returns {Object} Selected move for AI
 */
export const getAIMove = (pokemon, opponentPokemon) => {
  if (!pokemon || !opponentPokemon) return null;
  
  // Normalize moves array
  let moves = [];
  
  if (pokemon.moves) {
    if (Array.isArray(pokemon.moves)) {
      // Handle both direct move objects and move references
      moves = pokemon.moves.map(m => m.move || m).filter(Boolean);
    }
  }
  
  // If no moves found, return default move
  if (moves.length === 0) {
    const defaultType = extractTypes(pokemon)[0] || 'normal';
    return {
      name: "tackle",
      type: { name: defaultType },
      damage_class: { name: 'physical' },
      power: 40,
      accuracy: 100
    };
  }
  
  // Get opponent's types for effectiveness calculation
  const opponentTypes = extractTypes(opponentPokemon);
  
  // First, try to find a super effective move
  let bestMoveIndex = -1;
  let bestEffectiveness = 0;
  
  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    if (move.type) {
      const effectiveness = calculateTypeEffectiveness(move.type.name, opponentTypes);
      
      if (effectiveness > bestEffectiveness) {
        bestEffectiveness = effectiveness;
        bestMoveIndex = i;
      }
    }
  }
  
  // If we found a good move, use it
  if (bestMoveIndex !== -1) {
    return moves[bestMoveIndex];
  }
  
  // Otherwise, pick a random move
  return getRandomMove(moves);
};

/**
 * Execute a single turn of battle
 * @param {Object} attacker - Attacking Pokemon
 * @param {Object} defender - Defending Pokemon
 * @param {Object} move - Move being used
 * @returns {Object} Result of the turn
 */
export const executeTurn = (attacker, defender, move) => {
  if (!attacker || !defender || !move) {
    return {
      attacker: attacker?.name || "Unknown",
      defender: defender?.name || "Unknown",
      move: move?.name || "Unknown",
      damage: 0,
      effectiveness: 'normal',
      critical: false,
      newHP: defender?.currentHP || 0,
      hpPercentage: 0,hasFainted: false,
      message: "Unable to execute turn - missing data"
    };
  }
  
  // Get speed stat for critical hit calculation
  const getSpeed = (pokemon) => {
    if (!pokemon.stats) return 50;
    const speedStat = pokemon.stats.find(stat => stat.stat.name === 'speed');
    return speedStat?.base_stat || 50;
  };
  
  // Check for critical hit
  const speedStat = getSpeed(attacker);
  const criticalHit = isCriticalHit(speedStat);
  
  // Calculate damage
  const result = calculateMoveDamage(attacker, defender, move, criticalHit);
  
  // Get max HP with fallback
  const getMaxHp = (pokemon) => {
    if (!pokemon.stats) return 100;
    const hpStat = pokemon.stats.find(stat => stat.stat.name === 'hp');
    return hpStat?.base_stat || 100;
  };
  
  // Update defender's HP
  const maxHp = getMaxHp(defender);
  const currentHp = typeof defender.currentHP === 'number' ? defender.currentHP : maxHp;
  const newHp = Math.max(0, currentHp - result.damage);
  
  // Check if fainted
  const hasFainted = newHp <= 0;
  
  // Additional message if fainted
  let message = result.message;
  if (hasFainted) {
    message += ` ${defender.name} fainted!`;
  }
  
  return {
    attacker: attacker.name,
    defender: defender.name,
    move: move.name,
    damage: result.damage,
    effectiveness: result.effectiveness,
    critical: result.critical,
    newHP: newHp,
    hpPercentage: (newHp / maxHp) * 100,
    hasFainted,
    message
  };
};

/**
 * Get Pokémon stat total for use in team balancing
 * @param {Object} pokemon - Pokemon to calculate stats for
 * @returns {number} Total of all base stats
 */
export const getPokemonStatTotal = (pokemon) => {
  if (!pokemon || !pokemon.stats || !Array.isArray(pokemon.stats)) {
    return 300; // Reasonable default if stats are missing
  }
  
  return pokemon.stats.reduce((total, stat) => {
    return total + (stat.base_stat || 0);
  }, 0);
};

/**
 * Calculate team strength (average of all Pokemon's stat totals)
 * @param {Array} team - Array of Pokemon objects
 * @returns {number} Average team strength
 */
export const calculateTeamStrength = (team) => {
  if (!team || !team.length) return 0;
  
  const totalStatSum = team.reduce((total, pokemon) => {
    return total + getPokemonStatTotal(pokemon);
  }, 0);
  
  return totalStatSum / team.length;
};

/**
 * Generate AI team based on difficulty level
 * @param {Array} availablePokemon - Pool of available Pokemon
 * @param {Array} playerTeam - Player's team for strength comparison
 * @param {string} difficulty - Difficulty level ('easy', 'medium', 'hard')
 * @param {number} teamSize - Size of team to generate
 * @returns {Array} Generated AI team
 */
export const generateAITeam = (availablePokemon, playerTeam, difficulty = 'medium', maxTeamSize = 6) => {
  if (!availablePokemon || !availablePokemon.length) return [];
  
  // Generate random team size between 1 and maxTeamSize
  const teamSize = Math.floor(Math.random() * maxTeamSize) + 1;
  
  // Calculate player team strength
  const playerStrength = calculateTeamStrength(playerTeam);
  let targetStrength;
  
  // Adjust target strength based on difficulty
  switch (difficulty) {
    case 'easy':
      targetStrength = playerStrength * 0.7; // 30% weaker
      break;
    case 'medium':
      targetStrength = playerStrength * 1.0; // Equal strength
      break;
    case 'hard':
      targetStrength = playerStrength * 1.3; // 30% stronger
      break;
    default:
      targetStrength = playerStrength;
  }
  
  // Filter out Pokemon without stats and make a safe copy
  const validPokemon = availablePokemon
    .filter(p => p && p.stats && Array.isArray(p.stats))
    .map(p => ({...p}));
  
  if (validPokemon.length === 0) {
    console.error('No valid Pokémon found for AI team generation');
    return [];
  }
  
  // Sort available Pokémon by stat total
  const sortedPokemon = [...validPokemon].sort((a, b) => {
    return getPokemonStatTotal(a) - getPokemonStatTotal(b);
  });
  
  const aiTeam = [];
  
  // Find the index in our sorted list closest to the target strength
  const targetIndex = sortedPokemon.findIndex(pokemon => {
    return getPokemonStatTotal(pokemon) > targetStrength;
  });
  
  // If no Pokemon found stronger than target, use the strongest available
  const effectiveTargetIndex = targetIndex === -1 ? sortedPokemon.length - 1 : targetIndex;
  
  // Choose Pokémon around that target index with some randomness
  const range = Math.floor(sortedPokemon.length * 0.2); // 20% range for variety
  
  for (let i = 0; i < teamSize; i++) {
    if (sortedPokemon.length === 0) break;
    
    // Pick from a range around the target index
    const minIndex = Math.max(0, effectiveTargetIndex - range);
    const maxIndex = Math.min(sortedPokemon.length - 1, effectiveTargetIndex + range);
    const randomIndex = Math.floor(minIndex + Math.random() * (maxIndex - minIndex + 1));
    
    // Clone the Pokemon to avoid reference issues
    const selectedPokemon = {...sortedPokemon[randomIndex]};
    
    // Set level and HP
    selectedPokemon.level = 50;
    const hpStat = selectedPokemon.stats.find(stat => stat.stat.name === 'hp');
    selectedPokemon.currentHP = hpStat?.base_stat || 100;
    
    // Add to team
    aiTeam.push(selectedPokemon);
    
    // Remove from available list to avoid duplicates
    sortedPokemon.splice(randomIndex, 1);
  }
  
  return aiTeam;
};

/**
 * Generate a balanced move set for a Pokemon
 * Used when move data is incomplete
 * @param {Object} pokemon - Pokemon to generate moves for
 * @returns {Array} Array of move objects
 */
export const generateMoveSet = (pokemon) => {
  if (!pokemon) return [];
  
  const types = extractTypes(pokemon);
  const primaryType = types[0] || 'normal';
  
  // Generate 4 moves: 2 of primary type, 1 coverage move, 1 status move
  const moveSet = [
    // Primary attack move
    {
      name: `${primaryType} attack`,
      type: { name: primaryType },
      damage_class: { name: 'physical' },
      power: 80,
      accuracy: 100
    },
    // Secondary attack of same type
    {
      name: `${primaryType} strike`,
      type: { name: primaryType },
      damage_class: { name: 'special' },
      power: 70,
      accuracy: 95
    },
    // Coverage move (different type)
    {
      name: 'coverage move',
      type: { name: getCoverageType(primaryType) },
      damage_class: { name: 'physical' },
      power: 75,
      accuracy: 95
    },
    // Status move
    {
      name: 'stat boost',
      type: { name: primaryType },
      damage_class: { name: 'status' },
      power: null,
      accuracy: 100
    }
  ];
  
  return moveSet;
};

/**
 * Helper to choose a coverage type that complements the primary type
 * @param {string} primaryType - Pokemon's primary type
 * @returns {string} A complementary type for coverage
 */
function getCoverageType(primaryType) {
  // Map of good coverage types for each primary type
  const coverageMap = {
    normal: 'fighting',
    fire: 'ground',
    water: 'electric',
    electric: 'ground',
    grass: 'poison',
    ice: 'rock',
    fighting: 'psychic',
    poison: 'ground',
    ground: 'water',
    flying: 'electric',
    psychic: 'dark',
    bug: 'flying',
    rock: 'water',
    ghost: 'dark',
    dragon: 'ice',
    dark: 'fighting',
    steel: 'fire',
    fairy: 'steel'
  };
  
  return coverageMap[primaryType] || 'normal';
}

// Export all functions
export {
  TYPE_CHART,
  getTypeName,
  getCoverageType
};