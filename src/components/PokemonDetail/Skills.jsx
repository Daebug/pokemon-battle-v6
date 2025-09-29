import { useState, useEffect } from 'react';
import { Zap, Shield, Swords, Loader2, AlertTriangle } from 'lucide-react';

const Skills = ({ moves }) => {
  const [moveDetails, setMoveDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [visibleMoves, setVisibleMoves] = useState(8);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const fetchMoveDetails = async () => {
      setLoading(true);
      
      try {
        // Sort moves by level required
        const sortedMoves = [...moves].sort((a, b) => {
          const levelA = a.version_group_details[0]?.level_learned_at || 0;
          const levelB = b.version_group_details[0]?.level_learned_at || 0;
          return levelA - levelB;
        });
        
        // Only fetch details for the first 50 moves to avoid rate limiting
        const movesToFetch = sortedMoves.slice(0, 50);
        
        const movePromises = movesToFetch.map(async (moveData) => {
          try {
            const response = await fetch(moveData.move.url);
            
            if (!response.ok) {
              throw new Error(`Failed to fetch move: ${response.status}`);
            }
            
            const data = await response.json();
            
            return {
              ...data,
              level: moveData.version_group_details[0]?.level_learned_at || 0,
              learnMethod: moveData.version_group_details[0]?.move_learn_method.name || 'unknown'
            };
          } catch (error) {
            console.error(`Error fetching move ${moveData.move.name}:`, error);
            return null;
          }
        });
        
        const fetchedMoves = (await Promise.all(movePromises)).filter(move => move !== null);
        setMoveDetails(fetchedMoves);
      } catch (error) {
        console.error('Error fetching move details:', error);
        setError('Failed to load moves. Try again later.');
      } finally {
        setLoading(false);
      }
    };
    
    if (moves && moves.length > 0) {
      fetchMoveDetails();
    } else {
      setLoading(false);
      setError('No move data available for this Pokémon.');
    }
  }, [moves]);
  
  const filteredMoves = () => {
    if (filter === 'all') return moveDetails;
    return moveDetails.filter(move => move.damage_class.name === filter);
  };
  
  const loadMore = () => {
    setVisibleMoves(prev => prev + 8);
  };
  
  const getTypeColor = (type) => {
    return `type-${type}`;
  };
  
  const getMoveIcon = (damageClass) => {
    switch (damageClass) {
      case 'physical':
        return <Swords size={16} />;
      case 'special':
        return <Zap size={16} />;
      case 'status':
        return <Shield size={16} />;
      default:
        return null;
    }
  };
  
  return (
    <div className="skills-container p-3 sm:p-4 cyberpunk-border overflow-hidden">
      <h3 className="text-lg sm:text-xl mb-3 md:mb-4 cyberpunk-glow">Moves & Abilities</h3>
      
      {/* Responsive filter buttons that stack on small screens */}
      <div className="filters mb-4 flex flex-wrap gap-2">
        <button 
          className={`px-2 sm:px-3 py-1 rounded text-sm ${filter === 'all' ? 'cyberpunk-border' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button 
          className={`px-2 sm:px-3 py-1 rounded flex items-center text-sm ${filter === 'physical' ? 'cyberpunk-border' : ''}`}
          onClick={() => setFilter('physical')}
        >
          <Swords size={14} className="mr-1" /> Physical
        </button>
        <button 
          className={`px-2 sm:px-3 py-1 rounded flex items-center text-sm ${filter === 'special' ? 'cyberpunk-border' : ''}`}
          onClick={() => setFilter('special')}
        >
          <Zap size={14} className="mr-1" /> Special
        </button>
        <button 
          className={`px-2 sm:px-3 py-1 rounded flex items-center text-sm ${filter === 'status' ? 'cyberpunk-border' : ''}`}
          onClick={() => setFilter('status')}
        >
          <Shield size={14} className="mr-1" /> Status
        </button>
      </div>
      
      {loading ? (
        <div className="p-4 text-center">
          <Loader2 size={24} className="animate-spin mx-auto mb-2" />
          <p>Loading moves data...</p>
        </div>
      ) : error ? (
        <div className="p-4 text-center">
          <AlertTriangle size={24} className="text-primary mx-auto mb-2" />
          <p className="text-primary">{error}</p>
        </div>
      ) : moveDetails.length === 0 ? (
        <div className="p-4 text-center">
          <p>No moves data available.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
            {filteredMoves().slice(0, visibleMoves).map((move, index) => (
              <div 
                key={index} 
                className="move-card p-2 sm:p-3 bg-dark cyberpunk-border hover:cyberpunk-glow transition-all text-sm"
              >
                <div className="flex justify-between items-center">
                  <h4 className="capitalize font-bold text-sm sm:text-base truncate mr-2">{move.name.replace('-', ' ')}</h4>
                  <div className={`px-2 py-1 rounded text-xs ${getTypeColor(move.type.name)}`}>
                    {move.type.name}
                  </div>
                </div>
                
                <div className="mt-2 flex items-center gap-2">
                  {getMoveIcon(move.damage_class.name)}
                  <span className="capitalize text-xs sm:text-sm">{move.damage_class.name}</span>
                </div>
                
                <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                  {move.power && (
                    <div>
                      <span className="text-[10px] sm:text-xs opacity-70">Power</span>
                      <p>{move.power}</p>
                    </div>
                  )}
                  
                  {move.pp && (
                    <div>
                      <span className="text-[10px] sm:text-xs opacity-70">PP</span>
                      <p>{move.pp}</p>
                    </div>
                  )}
                  
                  {move.accuracy && (
                    <div>
                      <span className="text-[10px] sm:text-xs opacity-70">Accuracy</span>
                      <p>{move.accuracy}%</p>
                    </div>
                  )}
                </div>
                
                <div className="mt-2 text-[10px] sm:text-xs">
                  {move.level > 0 && (
                    <span className="text-secondary">Learned at level {move.level}</span>
                  )}
                  {move.learnMethod !== 'level-up' && move.learnMethod !== 'unknown' && (
                    <span className="text-warning">
                      Learn method: {move.learnMethod.replace('-', ' ')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {filteredMoves().length > visibleMoves && (
            <div className="text-center mt-4">
              <button 
                className="pixel-btn text-sm"
                onClick={loadMore}
              >
                Load More Moves
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Skills;