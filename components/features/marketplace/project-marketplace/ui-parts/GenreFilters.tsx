import React from 'react';

interface GenreFiltersProps {
  selectedGenre: string;
  onSelect: (g: string) => void;
  genres?: string[];
}

const FALLBACK_GENRES = ['R&B', 'Electronic', 'Hip-Hop', 'Jazz', 'Folk', 'Ambient', 'Pop', 'Classical', 'Cinematic', 'Rock', 'Gospel', 'Reggae', 'Dancehall', 'Highlife', 'Country', 'Blues', 'Soul', 'Trap'];

export const GenreFilters: React.FC<GenreFiltersProps> = ({ selectedGenre, onSelect, genres: apiGenres }) => {
  const genres = ['All Genres', ...(apiGenres && apiGenres.length > 0 ? apiGenres : FALLBACK_GENRES)];

  return (
    <div className="flex space-x-3 overflow-x-auto pb-4 custom-scrollbar lg:max-w-238.75 xl:max-w-300">
      {genres.map((genre) => (
        <button
          key={genre}
          onClick={() => onSelect(genre)}
          className={`whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all ${
            selectedGenre === genre
              ? 'bg-primary-green text-white shadow-lg shadow-primary-green/20' 
              : 'bg-glass-bg text-text-muted hover:bg-black/15 hover:text-white border border-border-muted'
          }`}
        >
          {genre}
        </button>
      ))}
    </div>
  );
};