import React from 'react';
import './SearchBar.css';

function SearchBar({ searchTerm, setSearchTerm, onSearch }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(searchTerm);
  };

  const handleClear = () => {
    setSearchTerm('');
    onSearch('');
  };

  return (
    <div className="search-bar">
      <form onSubmit={handleSubmit}>
        <div className="search-input-group">
          <input
            type="text"
            placeholder="Search tenders by keyword (e.g., cloud, software, construction)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <button type="submit" className="search-button">
            🔍 Search
          </button>
          {searchTerm && (
            <button type="button" onClick={handleClear} className="clear-button">
              ✕ Clear
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default SearchBar;

// Made with Bob
