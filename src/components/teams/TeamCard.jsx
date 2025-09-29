import { Link } from 'react-router-dom';
import { Pencil, Trash2, Zap } from 'lucide-react';

const TeamCard = ({ team, onDelete, onBattle }) => {
  const handleDelete = (e) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Prevent event bubbling
    
    if (window.confirm(`Are you sure you want to delete the team "${team.name}"?`)) {
      onDelete(team.id);
    }
  };
  
  const handleBattle = (e) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Prevent event bubbling
    
    // Make a deep copy of the team to avoid reference issues
    const teamCopy = {
      ...team,
      pokemon: team.pokemon.map(pokemon => ({...pokemon}))  // Deep copy each Pokemon
    };
    
    // Pass the team to the battle component via navigation state
    onBattle(teamCopy);
  };
  
  return (
    <div className="team-card cyberpunk-border p-4">
      <div className="flex justify-between items-start">
        <h3 className="text-xl capitalize cyberpunk-glow">{team.name}</h3>
        
        <div className="flex space-x-2">
          <Link 
            to={`/teams/edit/${team.id}`}
            className="p-2 text-secondary hover:text-primary"
            title="Edit Team"
          >
            <Pencil size={18} />
          </Link>
          
          <button 
            className="p-2 text-secondary hover:text-primary"
            onClick={handleDelete}
            title="Delete Team"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>
      
      <p className="text-sm text-secondary mb-4">
        Created: {new Date(team.createdAt).toLocaleDateString()}
        {team.updatedAt && ` • Updated: ${new Date(team.updatedAt).toLocaleDateString()}`}
      </p>
      
      {team.description && (
        <p className="my-2">{team.description}</p>
      )}
      
      <div className="team-members mt-4">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {team.pokemon.map((pokemon, index) => (
            <Link 
              key={`${pokemon.id}-${index}`}
              to={`/pokemon/${pokemon.id}`}
              className="pokemon-tile group relative p-1 text-center border border-secondary bg-dark hover:bg-opacity-70 rounded"
            >
              <img 
                src={pokemon.sprite} 
                alt={pokemon.name}
                className="w-16 h-16 mx-auto"
              />
              <p className="text-xs capitalize truncate">{pokemon.name}</p>
              
              <div className="absolute inset-0 bg-black bg-opacity-70 flex justify-center items-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="text-xs text-center">
                  <p className="capitalize">{pokemon.name}</p>
                  <div className="flex justify-center gap-1 mt-1">
                    {pokemon.types.map(type => (
                      <span 
                        key={type.type.name} 
                        className={`type-${type.type.name} px-1 py-0.5 rounded text-[10px] uppercase`}
                      >
                        {type.type.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          ))}
          
          {/* Empty slots */}
          {Array(6 - team.pokemon.length).fill(0).map((_, index) => (
            <Link 
              key={`empty-${index}`}
              to={`/teams/edit/${team.id}`}
              className="empty-slot flex justify-center items-center border border-dashed border-secondary rounded h-24"
            >
              <span className="text-xs text-secondary">Empty</span>
            </Link>
          ))}
        </div>
      </div>
      
      <div className="mt-6 text-center">
        <button 
          className="pixel-btn flex items-center mx-auto"
          onClick={handleBattle}
          disabled={team.pokemon.length === 0}
        >
          <Zap size={16} className="mr-1" />
          Battle with this Team
        </button>
      </div>
    </div>
  );
};

export default TeamCard;