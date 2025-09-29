import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { useTeams } from '../../contexts/TeamsContext';
import TeamCard from './TeamCard';

const TeamList = () => {
  const { teams, loading, error, deleteTeamById } = useTeams();
  const navigate = useNavigate();
  
  const handleDeleteTeam = async (id) => {
    try {
      await deleteTeamById(id);
    } catch (err) {
      console.error('Failed to delete team:', err);
      alert('Failed to delete team. Please try again.');
    }
  };
  
  const handleBattleWithTeam = (team) => {
    if (!team || !team.pokemon || team.pokemon.length === 0) {
      alert('Cannot battle with an empty team. Add Pokémon to your team first.');
      return;
    }
    
    console.log("Starting battle with team:", team);
    
    // Create a deep copy of the team to avoid reference issues
    const teamCopy = {
      ...team,
      pokemon: team.pokemon.map(pokemon => ({...pokemon}))
    };
    
    // Navigate to battle with the selected team in state
    navigate('/battle', { 
      state: { 
        selectedTeam: teamCopy, 
        isTeamBattle: true 
      } 
    });
  };
  
  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-secondary border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
        <p className="mt-4">Loading your teams...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-primary text-xl">{error}</p>
        <button 
          className="mt-4 pixel-btn"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }
  
  return (
    <div className="teams-container">
      <div className="mb-8 text-center">
        <h2 className="text-3xl cyberpunk-glow">POKÉMON TEAMS</h2>
        <p className="mt-2">Create and manage your battle teams</p>
      </div>
      
      <div className="mb-6 flex justify-end">
        <Link to="/teams/create" className="pixel-btn flex items-center">
          <Plus size={16} className="mr-1" />
          Create New Team
        </Link>
      </div>
      
      {teams.length === 0 ? (
        <div className="text-center py-12">
          <div className="mb-4">
            <Users size={48} className="mx-auto text-secondary opacity-50" />
          </div>
          <h3 className="text-xl mb-2">No teams created yet</h3>
          <p className="mb-4">Create your first battle team to start competing</p>
          <Link to="/teams/create" className="pixel-btn">
            Create New Team
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {teams.map(team => (
            <TeamCard 
              key={team.id} 
              team={team} 
              onDelete={handleDeleteTeam} 
              onBattle={handleBattleWithTeam}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamList;