// Format a string by capitalizing first letter and replacing hyphens with spaces
export const formatName = (name) => {
  if (!name) return '';
  
  return name
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Get color for stat bars
export const getStatColor = (statName) => {
  const colors = {
    'hp': 'var(--color-primary)',
    'attack': 'var(--color-warning)',
    'defense': 'var(--color-accent)',
    'special-attack': 'var(--color-secondary)',
    'special-defense': 'var(--color-tertiary)',
    'speed': 'var(--color-light)'
  };
  
  return colors[statName] || 'var(--color-secondary)';
};

// Format stat name for display
export const formatStatName = (statName) => {
  const statNames = {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Sp. Atk',
    'special-defense': 'Sp. Def',
    'speed': 'Speed'
  };
  
  return statNames[statName] || statName;
};

// Get an emoji based on type
export const getTypeEmoji = (type) => {
  const emojiMap = {
    'normal': '🔄',
    'fire': '🔥',
    'water': '💧',
    'electric': '⚡',
    'grass': '🍃',
    'ice': '❄️',
    'fighting': '👊',
    'poison': '☠️',
    'ground': '🌋',
    'flying': '🦅',
    'psychic': '🔮',
    'bug': '🐛',
    'rock': '🪨',
    'ghost': '👻',
    'dragon': '🐉',
    'dark': '🌑',
    'steel': '⚙️',
    'fairy': '✨'
  };
  
  return emojiMap[type] || '❓';
};

// Generate a random ID for new entities
export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
};

// Calculate average stats for a Pokemon
export const calculateAverageStats = (pokemon) => {
  if (!pokemon || !pokemon.stats) return 0;
  
  const total = pokemon.stats.reduce((sum, stat) => sum + stat.base_stat, 0);
  return Math.floor(total / 6);
};

// Debounce function for search inputs
export const debounce = (func, delay) => {
  let timeoutId;
  
  return function(...args) {
    clearTimeout(timeoutId);
    
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
};

// Format date for display
export const formatDate = (dateString) => {
  if (!dateString) return '';
  
  const date = new Date(dateString);
  
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
};

// Check if a value is a valid URL
export const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

// Calculate level based on base experience
export const calculateLevel = (baseExp) => {
  if (!baseExp) return 50; // Default level
  
  // Simple formula to derive level from base experience
  // Most Pokémon have base exp between 50-300
  return Math.min(100, Math.max(1, Math.floor(baseExp / 3)));
};

// Get weakness/resistance multiplier based on types
export const getTypeEffectiveness = (attackType, defenseTypes) => {
  const typeChart = {
    'normal': { 
      weakTo: ['fighting'],
      resistantTo: [],
      immuneTo: ['ghost']
    },
    'fire': { 
      weakTo: ['water', 'ground', 'rock'],
      resistantTo: ['fire', 'grass', 'ice', 'bug', 'steel', 'fairy'],
      immuneTo: []
    },
    'water': { 
      weakTo: ['electric', 'grass'],
      resistantTo: ['fire', 'water', 'ice', 'steel'],
      immuneTo: []
    },
    'electric': { 
      weakTo: ['ground'],
      resistantTo: ['electric', 'flying', 'steel'],
      immuneTo: []
    },
    'grass': { 
      weakTo: ['fire', 'ice', 'poison', 'flying', 'bug'],
      resistantTo: ['water', 'electric', 'grass', 'ground'],
      immuneTo: []
    },
    'ice': { 
      weakTo: ['fire', 'fighting', 'rock', 'steel'],
      resistantTo: ['ice'],
      immuneTo: []
    },
    'fighting': { 
      weakTo: ['flying', 'psychic', 'fairy'],
      resistantTo: ['bug', 'rock', 'dark'],
      immuneTo: []
    },
    'poison': { 
      weakTo: ['ground', 'psychic'],
      resistantTo: ['grass', 'fighting', 'poison', 'bug', 'fairy'],
      immuneTo: []
    },
    'ground': { 
      weakTo: ['water', 'grass', 'ice'],
      resistantTo: ['poison', 'rock'],
      immuneTo: ['electric']
    },
    'flying': { 
      weakTo: ['electric', 'ice', 'rock'],
      resistantTo: ['grass', 'fighting', 'bug'],
      immuneTo: ['ground']
    },
    'psychic': { 
      weakTo: ['bug', 'ghost', 'dark'],
      resistantTo: ['fighting', 'psychic'],
      immuneTo: []
    },
    'bug': { 
      weakTo: ['fire', 'flying', 'rock'],
      resistantTo: ['grass', 'fighting', 'ground'],
      immuneTo: []
    },
    'rock': { 
      weakTo: ['water', 'grass', 'fighting', 'ground', 'steel'],
      resistantTo: ['normal', 'fire', 'poison', 'flying'],
      immuneTo: []
    },
    'ghost': { 
      weakTo: ['ghost', 'dark'],
      resistantTo: ['poison', 'bug'],
      immuneTo: ['normal', 'fighting']
    },
    'dragon': { 
      weakTo: ['ice', 'dragon', 'fairy'],
      resistantTo: ['fire', 'water', 'electric', 'grass'],
      immuneTo: []
    },
    'dark': { 
      weakTo: ['fighting', 'bug', 'fairy'],
      resistantTo: ['ghost', 'dark'],
      immuneTo: ['psychic']
    },
    'steel': { 
      weakTo: ['fire', 'fighting', 'ground'],
      resistantTo: ['normal', 'grass', 'ice', 'flying', 'psychic', 'bug', 'rock', 'dragon', 'steel', 'fairy'],
      immuneTo: ['poison']
    },
    'fairy': { 
      weakTo: ['poison', 'steel'],
      resistantTo: ['fighting', 'bug', 'dark'],
      immuneTo: ['dragon']
    }
  };
  
  // Initialize multiplier
  let multiplier = 1;
  
  // Check effectiveness against each defensive type
  for (const defenseType of defenseTypes) {
    const defenseTypeName = typeof defenseType === 'string' ? defenseType : defenseType.type.name;
    const typeInfo = typeChart[defenseTypeName];
    
    if (!typeInfo) continue;
    
    // Immune (no effect)
    if (typeInfo.immuneTo.includes(attackType)) {
      return 0;
    }
    
    // Weak to (super effective)
    if (typeInfo.weakTo.includes(attackType)) {
      multiplier *= 2;
    }
    
    // Resistant to (not very effective)
    if (typeInfo.resistantTo.includes(attackType)) {
      multiplier *= 0.5;
    }
  }
  
  return multiplier;
};

// Get a descriptive message for type effectiveness
export const getEffectivenessMessage = (multiplier) => {
  if (multiplier === 0) return "It has no effect...";
  if (multiplier >= 2) return "It's super effective!";
  if (multiplier <= 0.5) return "It's not very effective...";
  return "";
};

// Get CSS class based on type effectiveness
export const getEffectivenessClass = (multiplier) => {
  if (multiplier === 0) return "immune";
  if (multiplier >= 2) return "super-effective";
  if (multiplier <= 0.5) return "not-effective";
  return "normal-effective";
};