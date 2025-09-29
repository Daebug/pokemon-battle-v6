import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Menu, X, AlertTriangle, AlertCircle } from 'lucide-react';

// Context Providers and Hooks
import { PokemonProvider } from './contexts/PokemonContext';
import { FavoritesProvider, useFavorites } from './contexts/FavoritesContext';
import { TeamsProvider } from './contexts/TeamsContext';
import { BattleProvider } from './contexts/BattleContext';

// Pages & Components
import PokedexList from './components/Pokedex/PokedexList';
import DetailView from './components/PokemonDetail/DetailView';
import FavoritesList from './components/Favorites/FavoritesList';
import TeamList from './components/Teams/TeamList';
import TeamCreator from './components/Teams/TeamCreator';
import BattleArena from './components/Battle/BattleArena';
import BattleHistory from './components/History/BattleHistory';

// The GlobalAlert component that uses the favorites context
const GlobalAlert = ({ isServerAvailable, error, clearError }) => {
  if (!error && isServerAvailable) return null;
  
  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      {!isServerAvailable && (
        <div className="bg-dark bg-opacity-90 border border-warning p-3 rounded mb-2 flex items-center shadow-lg">
          <AlertCircle size={18} className="text-warning mr-2 flex-shrink-0" />
          <div>
            <p className="text-sm">Server connection unavailable. Using local data.</p>
          </div>
        </div>
      )}
      
      {error && (
        <div className="bg-dark bg-opacity-90 border border-primary p-3 rounded shadow-lg">
          <div className="flex items-start">
            <AlertTriangle size={18} className="text-primary mr-2 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm">{error}</p>
              <button 
                className="text-xs mt-1 text-secondary underline"
                onClick={clearError}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Inner content component that can safely use the contexts
const AppContent = () => {
  const { error, clearError, isServerAvailable } = useFavorites();
  const [isNavOpen, setIsNavOpen] = useState(false);
  
  // Close mobile nav when window is resized to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768 && isNavOpen) {
        setIsNavOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isNavOpen]);
  
  return (
    <div className="app">
      <header className="header">
        <div className="container flex justify-between items-center">
          <Link to="/" className="logo">
            <h1 className="cyberpunk-glow">CYBER-POKÉMON</h1>
          </Link>
          
          <button 
            className="nav-toggle md:hidden" 
            onClick={() => setIsNavOpen(!isNavOpen)}
          >
            {isNavOpen ? <X /> : <Menu />}
          </button>
          
          <nav className={`main-nav ${isNavOpen ? 'active' : ''}`}>
            <ul>
              <li>
                <Link to="/" className="nav-link" onClick={() => setIsNavOpen(false)}>
                  Pokédex
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="nav-link" onClick={() => setIsNavOpen(false)}>
                  Favorites
                </Link>
              </li>
              <li>
                <Link to="/teams" className="nav-link" onClick={() => setIsNavOpen(false)}>
                  Teams
                </Link>
              </li>
              <li>
                <Link to="/battle" className="nav-link" onClick={() => setIsNavOpen(false)}>
                  Battle
                </Link>
              </li>
              <li>
                <Link to="/history" className="nav-link" onClick={() => setIsNavOpen(false)}>
                  History
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      
      <main className="container p-4">
        <Routes>
          <Route path="/" element={<PokedexList />} />
          <Route path="/pokemon/:id" element={<DetailView />} />
          <Route path="/favorites" element={<FavoritesList />} />
          <Route path="/teams" element={<TeamList />} />
          <Route path="/teams/create" element={<TeamCreator />} />
          <Route path="/teams/edit/:id" element={<TeamCreator />} />
          <Route path="/battle" element={<BattleArena />} />
          <Route path="/history" element={<BattleHistory />} />
        </Routes>
      </main>

      <GlobalAlert 
        error={error} 
        clearError={clearError} 
        isServerAvailable={isServerAvailable} 
      />
      
      <footer className="p-4 text-center mt-4">
        <p>© 2025 Cyber-Pokémon Battle Game | <span className="cyberpunk-glow">A Cyberpunk Pokémon Experience</span></p>
      </footer>
    </div>
  );
};

// Main App component that sets up the providers
function App() {
  return (
    <Router>
      <PokemonProvider>
        <FavoritesProvider>
          <TeamsProvider>
            <BattleProvider>
              <AppContent />
            </BattleProvider>
          </TeamsProvider>
        </FavoritesProvider>
      </PokemonProvider>
    </Router>
  );
}

export default App;