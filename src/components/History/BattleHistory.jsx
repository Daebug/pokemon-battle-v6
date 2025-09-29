import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Clock, Trophy, Medal, ArrowLeft, RefreshCw, Loader2, 
  AlertTriangle, Trash2, RotateCcw, CheckSquare, Square, AlertCircle
} from 'lucide-react';
import { useBattle } from '../../contexts/BattleContext';

const BattleHistory = () => {
  const { 
    battleHistory, 
    loadBattleHistory, 
    deleteBattleFromHistory, 
    clearBattleHistory 
  } = useBattle();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [selectedBattles, setSelectedBattles] = useState([]);
  const [deletingBattleId, setDeletingBattleId] = useState(null);
  
  // Load battle history on component mount
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      try {
        await loadBattleHistory();
      } catch (error) {
        console.error('Error loading battle history:', error);
        setError('Failed to load battle history. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchHistory();
  }, [loadBattleHistory]);
  
  // Handle deleting a single battle
  const handleDeleteBattle = async (battleId) => {
    if (deleting) return;
    
    const confirmDelete = window.confirm('Are you sure you want to delete this battle from history?');
    if (!confirmDelete) return;
    
    try {
      setDeleting(true);
      setDeletingBattleId(battleId);
      await deleteBattleFromHistory(battleId);
    } catch (error) {
      console.error('Failed to delete battle:', error);
      alert('Failed to delete battle. Please try again.');
    } finally {
      setDeleting(false);
      setDeletingBattleId(null);
    }
  };
  
  // Handle clearing entire battle history
  const handleClearHistory = async () => {
    const confirmClear = window.confirm('Are you sure you want to clear ALL battle history? This cannot be undone.');
    if (!confirmClear) return;
    
    try {
      setDeleting(true);
      await clearBattleHistory();
      setSelectedBattles([]); // Reset selected battles
    } catch (error) {
      console.error('Failed to clear battle history:', error);
      alert('Failed to clear battle history. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  // Toggle battle selection for bulk actions
  const toggleBattleSelection = (battleId) => {
    setSelectedBattles(prev => 
      prev.includes(battleId) 
        ? prev.filter(id => id !== battleId)
        : [...prev, battleId]
    );
  };
  
  // Select all battles
  const selectAllBattles = () => {
    setSelectedBattles(battleHistory.map(battle => battle.id));
  };
  
  // Deselect all battles
  const deselectAllBattles = () => {
    setSelectedBattles([]);
  };
  
  // Delete selected battles
  const handleDeleteSelectedBattles = async () => {
    if (deleting || selectedBattles.length === 0) return;
    
    const confirmDelete = window.confirm(`Are you sure you want to delete ${selectedBattles.length} selected battles?`);
    if (!confirmDelete) return;
    
    try {
      setDeleting(true);
      
      // Delete selected battles sequentially to ensure proper handling
      for (const battleId of selectedBattles) {
        await deleteBattleFromHistory(battleId);
      }
      
      // Clear selected battles
      setSelectedBattles([]);
    } catch (error) {
      console.error('Failed to delete selected battles:', error);
      alert('Failed to delete some battles. Please try again.');
    } finally {
      setDeleting(false);
    }
  };
  
  // Format date in a more readable way
  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Render battle history list
  const renderBattleHistoryList = () => {
    if (loading) {
      return (
        <div className="p-8 text-center">
          <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4">Loading battle history...</p>
        </div>
      );
    }
    
    if (error) {
      return (
        <div className="p-8 text-center">
          <AlertTriangle size={48} className="mx-auto text-primary mb-4" />
          <p className="text-xl text-primary mb-4">{error}</p>
          <button 
            onClick={() => loadBattleHistory()} 
            className="pixel-btn flex items-center mx-auto"
          >
            <RefreshCw size={16} className="mr-2" />
            Try Again
          </button>
        </div>
      );
    }
    
    if (battleHistory.length === 0) {
      return (
        <div className="text-center py-12 bg-dark bg-opacity-30 rounded-lg cyberpunk-border">
          <div className="mb-4">
            <Trophy size={48} className="mx-auto text-secondary opacity-50" />
          </div>
          <h3 className="text-xl mb-2 cyberpunk-glow">No battle history yet</h3>
          <p className="mb-4">Win some battles to build your legacy</p>
          <Link to="/battle" className="pixel-btn">
            Start Battle
          </Link>
        </div>
      );
    }
    
    return (
      <>
        {/* Batch action controls */}
        {battleHistory.length > 0 && (
          <div className="flex justify-between items-center mb-4 p-3 bg-dark bg-opacity-50 rounded-lg cyberpunk-border">
            <div className="flex items-center gap-2">
              <button 
                className="flex items-center gap-2 hover:text-secondary transition-colors"
                onClick={selectedBattles.length === battleHistory.length ? deselectAllBattles : selectAllBattles}
              >
                {selectedBattles.length === battleHistory.length ? (
                  <CheckSquare size={18} className="text-secondary" />
                ) : (
                  <Square size={18} />
                )}
                <span>{selectedBattles.length} / {battleHistory.length} selected</span>
              </button>
            </div>
            
            {selectedBattles.length > 0 && (
              <div className="flex items-center gap-2">
                <button 
                  className="pixel-btn flex items-center gap-1"
                  onClick={handleDeleteSelectedBattles}
                  disabled={deleting}
                >
                  {deleting ? (
                    <Loader2 size={14} className="animate-spin mr-1" />
                  ) : (
                    <Trash2 size={14} className="mr-1" />
                  )}
                  Delete Selected
                </button>
              </div>
            )}
          </div>
        )}
        
        {/* Battle history grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {battleHistory.map((battle, index) => (
            <div 
              key={battle.id || `battle-${index}`}
              className={`battle-history-card p-4 relative rounded-lg transition-all ${
                selectedBattles.includes(battle.id) 
                  ? 'cyberpunk-border bg-dark bg-opacity-50' 
                  : 'border-2 border-secondary hover:cyberpunk-border'
              } ${
                battle.result === 'win' 
                  ? 'hover:border-accent' 
                  : battle.result === 'lose' ? 'hover:border-primary' : ''
              }`}
            >
              {/* Selection control */}
              <div className="absolute top-3 left-3 z-10">
                <button
                  onClick={() => toggleBattleSelection(battle.id)}
                  className={`p-1 rounded-md transition-colors ${
                    selectedBattles.includes(battle.id) ? 'bg-secondary bg-opacity-20' : 'bg-dark bg-opacity-50'
                  }`}
                >
                  {selectedBattles.includes(battle.id) ? (
                    <CheckSquare size={18} className="text-secondary" />
                  ) : (
                    <Square size={18} />
                  )}
                </button>
              </div>
              
              {/* Delete button */}
              <button
                className={`absolute top-3 right-3 p-1 rounded-md hover:bg-primary hover:bg-opacity-20 transition-colors ${
                  deletingBattleId === battle.id ? 'animate-pulse' : ''
                }`}
                onClick={() => handleDeleteBattle(battle.id)}
                disabled={deleting}
                title="Delete Battle"
              >
                {deletingBattleId === battle.id ? (
                  <Loader2 size={18} className="animate-spin text-primary" />
                ) : (
                  <Trash2 size={18} className="text-secondary hover:text-primary" />
                )}
              </button>
              
              {/* Battle result header */}
              <div className="flex justify-between items-start mt-4 mb-3 pt-2 pb-2 border-b border-secondary">
                <div className="flex items-center">
                  {battle.result === 'win' ? (
                    <Trophy size={20} className="text-accent mr-2" />
                  ) : battle.result === 'lose' ? (
                    <Medal size={20} className="text-primary mr-2" />
                  ) : (
                    <AlertCircle size={20} className="text-warning mr-2" />
                  )}
                  <h3 className={`text-lg ${
                    battle.result === 'win' 
                      ? 'text-accent cyberpunk-glow' 
                      : battle.result === 'lose' ? 'text-primary' : 'text-warning'
                  }`}>
                    {battle.result === 'win' 
                      ? 'Victory' 
                      : battle.result === 'lose' ? 'Defeat' : 'Unknown Result'}
                  </h3>
                </div>
                
                <div className="flex items-center text-xs text-secondary bg-dark bg-opacity-50 px-2 py-1 rounded">
                  <Clock size={14} className="mr-1" />
                  {formatDate(battle.date || battle.timestamp || '')}
                </div>
              </div>
              
              {/* Battle details */}
              <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                <div className="bg-dark bg-opacity-30 p-2 rounded">
                  <span className="text-secondary text-xs block mb-1">Difficulty</span>
                  <span className="capitalize">{battle.difficulty || 'Unknown'}</span>
                </div>
                
                <div className="bg-dark bg-opacity-30 p-2 rounded">
                  <span className="text-secondary text-xs block mb-1">Battle Type</span>
                  <span>{battle.playerTeam && battle.playerTeam.length > 1 ? 'Team Battle' : 'Single Battle'}</span>
                </div>
                
                <div className="bg-dark bg-opacity-30 p-2 rounded col-span-2">
                  <span className="text-secondary text-xs block mb-1">Team Size</span>
                  <div className="flex justify-between">
                    <span>Your team: {battle.playerTeam?.length || 0}</span>
                    <span>Opponent: {battle.aiTeam?.length || 0}</span>
                  </div>
                </div>
              </div>
              
              {/* Battle teams */}
              <div className="teams grid grid-cols-2 gap-4">
                <div className="your-team bg-dark bg-opacity-20 p-3 rounded">
                  <h4 className="text-sm mb-2 text-secondary">Your Team</h4>
                  <div className="flex flex-wrap gap-1">
                    {battle.playerTeam && battle.playerTeam.map((pokemon, idx) => (
                      <Link 
                        key={`player-${idx}-${pokemon.id}`}
                        to={`/pokemon/${pokemon.id}`}
                        className="w-12 h-12 relative group rounded overflow-hidden border border-secondary hover:border-accent transition-colors"
                      >
                        <img 
                          src={pokemon.sprite || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`} 
                          alt={pokemon.name}
                          className="w-full h-full object-contain bg-dark bg-opacity-30"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
                          }}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-xs capitalize break-all text-center px-1">{pokemon.name}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
                
                <div className="opponent-team bg-dark bg-opacity-20 p-3 rounded">
                  <h4 className="text-sm mb-2 text-secondary">Opponent</h4>
                  <div className="flex flex-wrap gap-1">
                    {battle.aiTeam && battle.aiTeam.map((pokemon, idx) => (
                      <Link 
                        key={`ai-${idx}-${pokemon.id}`}
                        to={`/pokemon/${pokemon.id}`}
                        className="w-12 h-12 relative group rounded overflow-hidden border border-secondary hover:border-primary transition-colors"
                      >
                        <img 
                          src={pokemon.sprite || `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`} 
                          alt={pokemon.name}
                          className="w-full h-full object-contain bg-dark bg-opacity-30"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`;
                          }}
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-xs capitalize break-all text-center px-1">{pokemon.name}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Clear History Button */}
        {battleHistory.length > 0 && (
          <div className="mt-8 text-center">
            <button 
              className="pixel-btn flex items-center mx-auto bg-primary bg-opacity-10 hover:bg-opacity-20"
              onClick={handleClearHistory}
              disabled={deleting}
            >
              {deleting ? (
                <Loader2 size={16} className="animate-spin mr-2" />
              ) : (
                <RotateCcw size={16} className="mr-2" />
              )}
              Clear Entire Battle History
            </button>
          </div>
        )}
      </>
    );
  };
  
  return (
    <div className="battle-history-container max-w-4xl mx-auto">
      <div className="mb-6 text-center">
        <h2 className="text-3xl cyberpunk-glow">BATTLE HISTORY</h2>
        <p className="mt-2 mb-6">Your past battles in the cyber arena</p>
      </div>
      
      {renderBattleHistoryList()}
    </div>
  );
};

export default BattleHistory
