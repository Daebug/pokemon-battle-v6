import { useState, useEffect, useRef } from 'react';

const BattleAnimation = ({ playerPokemon, aiPokemon, battleLog }) => {
  const [playerAnimation, setPlayerAnimation] = useState('idle');
  const [aiAnimation, setAiAnimation] = useState('idle');
  const [damageAnimation, setDamageAnimation] = useState('');
  const [showAttackEffect, setShowAttackEffect] = useState(false);
  const [attackEffectType, setAttackEffectType] = useState('');
  const [attackPosition, setAttackPosition] = useState({ x: 0, y: 0 });
  const [latestLogEntry, setLatestLogEntry] = useState(null);
  const battleArenaRef = useRef(null);
  
  // Update animations based on battle log
  useEffect(() => {
    if (!battleLog || battleLog.length === 0) return;
    
    const latestLog = battleLog[battleLog.length - 1];
    if (!latestLog || (latestLogEntry && latestLogEntry === latestLog.message)) {
      return; // Skip if this entry has already been processed
    }
    
    setLatestLogEntry(latestLog.message);
    
    if (latestLog.type === 'player') {
      // Player attack animation
      setPlayerAnimation('attack');
      setDamageAnimation('ai');
      
      // Set attack effect type based on move
      if (latestLog.move) {
        const moveName = typeof latestLog.move === 'string' 
          ? latestLog.move.toLowerCase() 
          : latestLog.message.toLowerCase();
          
        let effectType = 'normal';
        
        if (moveName.includes('fire') || moveName.includes('burn') || moveName.includes('flame')) {
          effectType = 'fire';
        } else if (moveName.includes('water') || moveName.includes('hydro')) {
          effectType = 'water';
        } else if (moveName.includes('thunder') || moveName.includes('electr')) {
          effectType = 'electric';
        } else if (moveName.includes('leaf') || moveName.includes('grass')) {
          effectType = 'grass';
        }
        
        setAttackEffectType(effectType);
      }
      
      // Show attack effect
      if (battleArenaRef.current) {
        const rect = battleArenaRef.current.getBoundingClientRect();
        setAttackPosition({
          x: rect.width * 0.7,
          y: rect.height * 0.3,
        });
      }
      setShowAttackEffect(true);
      
      // Reset animations after delay
      setTimeout(() => {
        setPlayerAnimation('idle');
        setDamageAnimation('');
        setShowAttackEffect(false);
      }, 1000);
    } else if (latestLog.type === 'ai') {
      // AI attack animation
      setAiAnimation('attack');
      setDamageAnimation('player');
      
      // Set attack effect type based on move
      if (latestLog.move) {
        const moveName = typeof latestLog.move === 'string' 
          ? latestLog.move.toLowerCase() 
          : latestLog.message.toLowerCase();
          
        let effectType = 'normal';
        
        if (moveName.includes('fire') || moveName.includes('burn') || moveName.includes('flame')) {
          effectType = 'fire';
        } else if (moveName.includes('water') || moveName.includes('hydro')) {
          effectType = 'water';
        } else if (moveName.includes('thunder') || moveName.includes('electr')) {
          effectType = 'electric';
        } else if (moveName.includes('leaf') || moveName.includes('grass')) {
          effectType = 'grass';
        }
        
        setAttackEffectType(effectType);
      }
      
      // Show attack effect
      if (battleArenaRef.current) {
        const rect = battleArenaRef.current.getBoundingClientRect();
        setAttackPosition({
          x: rect.width * 0.3,
          y: rect.height * 0.7,
        });
      }
      setShowAttackEffect(true);
      
      // Reset animations after delay
      setTimeout(() => {
        setAiAnimation('idle');
        setDamageAnimation('');
        setShowAttackEffect(false);
      }, 1000);
    } else if (latestLog.type === 'result') {
      // Handle battle results
      if (latestLog.message.includes('fainted')) {
        if (latestLog.message.includes(playerPokemon?.name)) {
          setPlayerAnimation('faint');
        } else if (latestLog.message.includes(aiPokemon?.name)) {
          setAiAnimation('faint');
        }
      }
    }
  }, [battleLog, playerPokemon, aiPokemon, latestLogEntry]);
  
  // When Pokémon change, reset animations
  useEffect(() => {
    setPlayerAnimation('idle');
    setAiAnimation('idle');
    setDamageAnimation('');
    setShowAttackEffect(false);
    setLatestLogEntry(null);
  }, [playerPokemon, aiPokemon]);
  
  // Get animation classes based on state
  const getPlayerAnimationClass = () => {
    switch (playerAnimation) {
      case 'attack':
        return 'transform translate-x-4 scale-110 transition-transform duration-300';
      case 'faint':
        return 'opacity-50 transform translate-y-4 transition-all duration-500';
      case 'idle':
      default:
        return 'transition-transform duration-300';
    }
  };
  
  const getAiAnimationClass = () => {
    switch (aiAnimation) {
      case 'attack':
        return 'transform -translate-x-4 scale-110 transition-transform duration-300';
      case 'faint':
        return 'opacity-50 transform translate-y-4 transition-all duration-500';
      case 'idle':
      default:
        return 'transition-transform duration-300';
    }
  };
  
  const getDamageAnimationClass = () => {
    switch (damageAnimation) {
      case 'player':
        return 'player-damage';
      case 'ai':
        return 'ai-damage';
      default:
        return '';
    }
  };
  
  // Get attack effect element based on type
  const getAttackEffect = () => {
    const baseClasses = "absolute z-10 animate-pulse";
    
    switch (attackEffectType) {
      case 'fire':
        return (
          <div 
            className={`${baseClasses} text-4xl`}
            style={{ left: attackPosition.x, top: attackPosition.y }}
          >
            🔥
          </div>
        );
      case 'water':
        return (
          <div 
            className={`${baseClasses} text-4xl`}
            style={{ left: attackPosition.x, top: attackPosition.y }}
          >
            💧
          </div>
        );
      case 'electric':
        return (
          <div 
            className={`${baseClasses} text-4xl`}
            style={{ left: attackPosition.x, top: attackPosition.y }}
          >
            ⚡
          </div>
        );
      case 'grass':
        return (
          <div 
            className={`${baseClasses} text-4xl`}
            style={{ left: attackPosition.x, top: attackPosition.y }}
          >
            🍃
          </div>
        );
      case 'normal':
      default:
        return (
          <div 
            className={`${baseClasses} bg-white h-8 w-8 rounded-full opacity-70`}
            style={{ left: attackPosition.x, top: attackPosition.y }}
          ></div>
        );
    }
  };
  
  // Handle missing Pokémon data gracefully
  if (!playerPokemon || !aiPokemon) {
    return (
      <div className="battle-arena-stage relative min-h-[300px] flex justify-center items-center">
        <p>Preparing battle arena...</p>
      </div>
    );
  }
  
  // Safe access to HP stats
  const getMaxHp = (pokemon) => {
    if (!pokemon || !pokemon.stats) return 100;
    const hpStat = pokemon.stats.find(stat => stat.stat?.name === 'hp');
    return hpStat?.base_stat || 100;
  };
  
  // Calculate health percentages safely
  const playerMaxHp = getMaxHp(playerPokemon);
  const aiMaxHp = getMaxHp(aiPokemon);
  
  const playerHealthPercent = playerPokemon && typeof playerPokemon.currentHP === 'number'
    ? Math.max(0, Math.min(100, (playerPokemon.currentHP / playerMaxHp) * 100))
    : 100;
    
  const aiHealthPercent = aiPokemon && typeof aiPokemon.currentHP === 'number'
    ? Math.max(0, Math.min(100, (aiPokemon.currentHP / aiMaxHp) * 100))
    : 100;
  
  return (
    <div 
      ref={battleArenaRef}
      className={`battle-arena-stage relative min-h-[300px] ${getDamageAnimationClass()}`}
    >
      {/* Battle Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-dark to-tertiary opacity-30"></div>
      
      {/* Grid lines for cyberpunk effect */}
      <div className="absolute inset-0 grid-bg">
        <div className="grid-lines-horizontal"></div>
        <div className="grid-lines-vertical"></div>
      </div>
      
      {/* Player Pokémon */}
      <div className="player-area absolute left-[10%] bottom-[20%] z-10">
        <div className={`${getPlayerAnimationClass()}`}>
          <img 
            src={playerPokemon?.sprites?.back_default} 
            alt={playerPokemon?.name}
            className="w-32 h-32 md:w-40 md:h-40 pixelated"
          />
        </div>
        
        <div className="player-health-bar absolute -top-8 left-0 w-full">
          <div className="text-xs mb-1 flex justify-between">
            <span className="capitalize">{playerPokemon?.name}</span>
            <span>
              {Math.ceil(playerPokemon?.currentHP || 0)}/{playerMaxHp}
            </span>
          </div>
          <div className="health-bar">
            <div 
              className="health-bar-fill"
              style={{ width: `${playerHealthPercent}%` }}
            ></div>
          </div>
        </div>
      </div>
      
      {/* AI Pokémon */}
      <div className="ai-area absolute right-[10%] top-[20%] z-10">
        <div className={`${getAiAnimationClass()}`}>
          <img 
            src={aiPokemon?.sprites?.front_default} 
            alt={aiPokemon?.name}
            className="w-32 h-32 md:w-40 md:h-40 pixelated"
          />
        </div>
        
        <div className="ai-health-bar absolute -top-8 left-0 w-full">
          <div className="text-xs mb-1 flex justify-between">
            <span className="capitalize">{aiPokemon?.name}</span>
            <span>
              {Math.ceil(aiPokemon?.currentHP || 0)}/{aiMaxHp}
            </span>
          </div>
          <div className="health-bar">
            <div 
              className="health-bar-fill"
              style={{ width: `${aiHealthPercent}%` }}
            ></div>
          </div>
        </div>
      </div>
      
      {/* Attack Effect */}
      {showAttackEffect && getAttackEffect()}
      
      {/* Platform/Stage */}
      <div className="player-platform absolute left-[10%] bottom-[10%] w-[30%] h-[5%] bg-dark cyberpunk-border opacity-70"></div>
      <div className="ai-platform absolute right-[10%] top-[10%] w-[30%] h-[5%] bg-dark cyberpunk-border opacity-70"></div>
      
      {/* Latest Move Display */}
      {battleLog && battleLog.length > 0 && (
        <div className="move-display absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center cyberpunk-glow text-lg max-w-[80%] z-20 bg-black bg-opacity-50 p-2 rounded">
          {battleLog[battleLog.length - 1].message}
        </div>
      )}
    </div>
  );
};

export default BattleAnimation;