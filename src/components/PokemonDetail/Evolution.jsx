import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowDown, Loader2 } from 'lucide-react';
import { getPokemonSpecies, getEvolutionChain, getPokemonDetails } from '../../services/api';

const Evolution = ({ pokemonId }) => {
  const [evolutionChain, setEvolutionChain] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 768);
  
  // Add window resize listener
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Determine if mobile view based on window width
  const isMobile = windowWidth < 640;
  
  useEffect(() => {
    const fetchEvolutionChain = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // First get species data to find evolution chain URL
        const speciesData = await getPokemonSpecies(pokemonId);
        
        // Then get the evolution chain data
        const evolutionData = await getEvolutionChain(speciesData.evolution_chain.url);
        
        // Process the evolution chain recursively
        const processEvolutionChain = async (chain) => {
          const evolutions = [];
          
          // Get the base form
          try {
            const basePokemon = await getPokemonDetails(chain.species.name);
            evolutions.push(basePokemon);
            
            // Process all evolution branches
            if (chain.evolves_to && chain.evolves_to.length > 0) {
              for (const evolution of chain.evolves_to) {
                const evolvedPokemon = await getPokemonDetails(evolution.species.name);
                // Add evolution details
                evolvedPokemon.evolution_details = evolution.evolution_details[0] || {};
                evolutions.push(evolvedPokemon);
                
                // Process next evolution in this branch
                if (evolution.evolves_to && evolution.evolves_to.length > 0) {
                  for (const furtherEvolution of evolution.evolves_to) {
                    const furtherEvolvedPokemon = await getPokemonDetails(furtherEvolution.species.name);
                    // Add evolution details
                    furtherEvolvedPokemon.evolution_details = furtherEvolution.evolution_details[0] || {};
                    evolutions.push(furtherEvolvedPokemon);
                  }
                }
              }
            }
          } catch (err) {
            console.error('Error processing evolution:', err);
          }
          
          return evolutions;
        };
        
        const chain = await processEvolutionChain(evolutionData.chain);
        setEvolutionChain(chain);
      } catch (err) {
        console.error('Error fetching evolution chain:', err);
        setError('Failed to load evolution data');
      } finally {
        setLoading(false);
      }
    };
    
    fetchEvolutionChain();
  }, [pokemonId]);
  
  // Helper to format evolution requirement
  const formatEvolutionRequirement = (details) => {
    if (!details) return 'Unknown';
    
    if (details.min_level) {
      return `Level ${details.min_level}`;
    } else if (details.item) {
      return `Use ${details.item.name.replace('-', ' ')}`;
    } else if (details.held_item) {
      return `Level up while holding ${details.held_item.name.replace('-', ' ')}`;
    } else if (details.trigger?.name === 'trade') {
      return 'Trade';
    } else if (details.min_happiness) {
      return `Happiness ≥ ${details.min_happiness}`;
    } else if (details.time_of_day) {
      return `Level up during ${details.time_of_day}`;
    } else if (details.known_move) {
      return `Level up with ${details.known_move.name.replace('-', ' ')}`;
    } else if (details.min_beauty) {
      return `Beauty ≥ ${details.min_beauty}`;
    } else {
      return 'Special condition';
    }
  };
  
  if (loading) {
    return (
      <div className="p-4 text-center">
        <Loader2 size={24} className="animate-spin mx-auto mb-2" />
        <p>Loading evolution data...</p>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="p-4 text-center text-primary">
        <p>{error}</p>
      </div>
    );
  }
  
  if (evolutionChain.length <= 1) {
    return (
      <div className="p-4 text-center">
        <p>This Pokémon does not evolve.</p>
      </div>
    );
  }
  
  const ArrowIcon = isMobile ? ArrowDown : ArrowRight;
  
  return (
    <div className="evolution-container p-3 sm:p-4 cyberpunk-border">
      <h3 className="text-lg sm:text-xl mb-3 md:mb-4 cyberpunk-glow">Evolution Chain</h3>
      
      <div className={`evolution-chain flex ${isMobile ? 'flex-col' : 'flex-row flex-wrap'} justify-around items-center gap-4`}>
        {evolutionChain.map((pokemon, index) => (
          <div key={pokemon.id} className={`evolution-item flex ${isMobile ? 'flex-col' : 'flex-row'} items-center my-2`}>
            {/* Pokémon card */}
            <Link 
              to={`/pokemon/${pokemon.id}`} 
              className={`pokemon-evolution p-2 ${pokemon.id === parseInt(pokemonId) ? 'cyberpunk-border' : ''}`}
            >
              <div className="text-center">
                <img 
                  src={pokemon.sprites.front_default} 
                  alt={pokemon.name} 
                  className="w-20 h-20 sm:w-24 sm:h-24 mx-auto"
                />
                <p className="capitalize text-center cyberpunk-glow text-sm sm:text-base">
                  {pokemon.name}
                </p>
                <p className="text-xs">#{pokemon.id}</p>
              </div>
            </Link>
            
            {/* Arrow and evolution details */}
            {index < evolutionChain.length - 1 && (
              <div className={`evolution-arrow flex ${isMobile ? 'flex-row py-2' : 'flex-col px-2'} items-center justify-center`}>
                <ArrowIcon className="text-secondary" />
                <span className="text-xs text-center ml-1">
                  {formatEvolutionRequirement(evolutionChain[index + 1]?.evolution_details)}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Evolution;