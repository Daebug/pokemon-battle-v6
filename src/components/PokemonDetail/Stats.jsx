import { useMemo } from 'react';

const Stats = ({ stats }) => {
  const maxStatValue = 255; // Maximum possible stat value in Pokémon games
  
  const statColors = {
    'hp': 'var(--color-primary)',
    'attack': 'var(--color-warning)',
    'defense': 'var(--color-accent)',
    'special-attack': 'var(--color-secondary)',
    'special-defense': 'var(--color-tertiary)',
    'speed': 'var(--color-light)'
  };
  
  const statNames = {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Sp. Atk',
    'special-defense': 'Sp. Def',
    'speed': 'Speed'
  };
  
  // Calculate total stats
  const totalStats = useMemo(() => {
    return stats.reduce((sum, stat) => sum + stat.base_stat, 0);
  }, [stats]);
  
  return (
    <div className="stats-container p-3 sm:p-4 cyberpunk-border">
      <h3 className="text-lg sm:text-xl mb-3 md:mb-4 cyberpunk-glow">Base Stats</h3>
      
      <div className="space-y-3 sm:space-y-4">
        {stats.map(stat => (
          <div key={stat.stat.name} className="stat-row">
            <div className="flex justify-between mb-1 items-center">
              <span className="font-bold text-sm sm:text-base">{statNames[stat.stat.name] || stat.stat.name}</span>
              <span className="cyberpunk-glow text-sm sm:text-base">{stat.base_stat}</span>
            </div>
            
            <div className="h-2 bg-dark cyberpunk-border overflow-hidden">
              <div 
                className="h-full pulsate transition-all duration-300 ease-in-out"
                style={{
                  width: `${(stat.base_stat / maxStatValue) * 100}%`,
                  backgroundColor: statColors[stat.stat.name] || 'var(--color-secondary)'
                }}
                aria-label={`${statNames[stat.stat.name]} stat: ${stat.base_stat}`}
              ></div>
            </div>
          </div>
        ))}
        
        <div className="stat-row mt-6 pt-4 border-t border-secondary">
          <div className="flex justify-between mb-1 items-center">
            <span className="font-bold text-sm sm:text-base">Total</span>
            <span className="cyberpunk-glow text-sm sm:text-base">{totalStats}</span>
          </div>
          
          <div className="h-2 bg-dark cyberpunk-border overflow-hidden">
            <div 
              className="h-full transition-all duration-300 ease-in-out"
              style={{
                width: `${(totalStats / (maxStatValue * 6)) * 100}%`,
                background: 'linear-gradient(to right, var(--color-primary), var(--color-secondary))'
              }}
              aria-label={`Total stats: ${totalStats}`}
            ></div>
          </div>
        </div>
      </div>
      
      <div className="mt-4 sm:mt-6 text-xs text-center">
        <p className="text-xs sm:text-sm">Stat rating: <span className="font-bold">{getTotalRating(totalStats)}</span></p>
      </div>
    </div>
  );
};

// Helper function to rate the Pokémon based on total stats
const getTotalRating = (total) => {
  if (total >= 600) return 'Legendary';
  if (total >= 500) return 'Very Strong';
  if (total >= 400) return 'Strong';
  if (total >= 300) return 'Average';
  return 'Basic';
};

export default Stats;