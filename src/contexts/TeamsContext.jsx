import { createContext, useState, useEffect, useContext } from 'react';
import { 
  getTeams, 
  getTeam, 
  createTeam, 
  updateTeam, 
  deleteTeam 
} from '../services/api';
import { 
  getTeamsFromStorage, 
  getTeamFromStorage, 
  saveTeamToStorage, 
  deleteTeamFromStorage 
} from '../services/localStorage';

const TeamsContext = createContext();

export const useTeams = () => {
  const context = useContext(TeamsContext);
  if (!context) {
    throw new Error('useTeams must be used within a TeamsProvider');
  }
  return context;
};

export const TeamsProvider = ({ children }) => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isServerAvailable, setIsServerAvailable] = useState(true);
  
  // Load teams from API or localStorage
  useEffect(() => {
    const loadTeams = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const data = await getTeams();
        setTeams(data);
        setIsServerAvailable(true);
      } catch (err) {
        console.error('Failed to fetch teams from API, falling back to localStorage:', err);
        setIsServerAvailable(false);
        
        // Fallback to localStorage
        const storedTeams = getTeamsFromStorage();
        setTeams(storedTeams);
      } finally {
        setLoading(false);
      }
    };
    
    loadTeams();
  }, []);
  
  // Get a single team by ID
  const getTeamById = async (id) => {
    try {
      if (isServerAvailable) {
        return await getTeam(id);
      } else {
        // Fallback to localStorage
        return getTeamFromStorage(id);
      }
    } catch (err) {
      console.error(`Failed to fetch team ${id}, falling back to localStorage:`, err);
      setIsServerAvailable(false);
      
      // Fallback to localStorage
      return getTeamFromStorage(id);
    }
  };
  
  // Create a new team
  const createNewTeam = async (team) => {
    try {
      if (isServerAvailable) {
        const newTeam = await createTeam(team);
        setTeams([...teams, newTeam]);
        return newTeam;
      } else {
        // Fallback to localStorage
        const newTeam = saveTeamToStorage(team);
        setTeams([...teams, newTeam]);
        return newTeam;
      }
    } catch (err) {
      console.error('Failed to create team, falling back to localStorage:', err);
      setIsServerAvailable(false);
      
      // Fallback to localStorage
      const newTeam = saveTeamToStorage(team);
      setTeams([...teams, newTeam]);
      return newTeam;
    }
  };
  
  // Update an existing team
  const updateTeamById = async (id, team) => {
    try {
      if (isServerAvailable) {
        const updatedTeam = await updateTeam(id, team);
        setTeams(teams.map(t => t.id === id ? updatedTeam : t));
        return updatedTeam;
      } else {
        // Fallback to localStorage
        const updatedTeam = saveTeamToStorage({ ...team, id });
        setTeams(teams.map(t => t.id === id ? updatedTeam : t));
        return updatedTeam;
      }
    } catch (err) {
      console.error(`Failed to update team ${id}, falling back to localStorage:`, err);
      setIsServerAvailable(false);
      
      // Fallback to localStorage
      const updatedTeam = saveTeamToStorage({ ...team, id });
      setTeams(teams.map(t => t.id === id ? updatedTeam : t));
      return updatedTeam;
    }
  };
  
  // Delete a team
  const deleteTeamById = async (id) => {
    try {
      if (isServerAvailable) {
        await deleteTeam(id);
        setTeams(teams.filter(t => t.id !== id));
        return true;
      } else {
        // Fallback to localStorage
        const result = deleteTeamFromStorage(id);
        if (result) {
          setTeams(teams.filter(t => t.id !== id));
        }
        return result;
      }
    } catch (err) {
      console.error(`Failed to delete team ${id}, falling back to localStorage:`, err);
      setIsServerAvailable(false);
      
      // Fallback to localStorage
      const result = deleteTeamFromStorage(id);
      if (result) {
        setTeams(teams.filter(t => t.id !== id));
      }
      return result;
    }
  };
  
  const value = {
    teams,
    loading,
    error,
    getTeamById,
    createNewTeam,
    updateTeamById,
    deleteTeamById
  };
  
  return (
    <TeamsContext.Provider value={value}>
      {children}
    </TeamsContext.Provider>
  );
};