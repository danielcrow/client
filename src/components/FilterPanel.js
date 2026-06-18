import React from 'react';
import './FilterPanel.css';

function FilterPanel({ filters, setFilters, buyers = [] }) {
  const handleChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleReset = () => {
    setFilters({
      limit: 100,
      publishedFrom: '',
      publishedTo: '',
      buyer: '',
      ibmOnly: false
    });
  };

  return (
    <div className="filter-panel">
      <h3>Filters</h3>
      <div className="filter-grid">
        <div className="filter-item">
          <label htmlFor="limit">Results Limit:</label>
          <select
            id="limit"
            value={filters.limit}
            onChange={(e) => handleChange('limit', parseInt(e.target.value))}
            className="filter-select"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100 (Max)</option>
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="buyer">Buyer Organization:</label>
          <input
            type="text"
            id="buyer"
            list="buyers-list"
            value={filters.buyer}
            onChange={(e) => handleChange('buyer', e.target.value)}
            placeholder="Type to search buyers..."
            className="filter-input"
          />
          <datalist id="buyers-list">
            <option value="">All Buyers</option>
            {buyers.map(buyer => (
              <option key={buyer} value={buyer} />
            ))}
          </datalist>
        </div>

        <div className="filter-item">
          <label htmlFor="publishedFrom">Published From:</label>
          <input
            type="date"
            id="publishedFrom"
            value={filters.publishedFrom}
            onChange={(e) => handleChange('publishedFrom', e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-item">
          <label htmlFor="publishedTo">Published To:</label>
          <input
            type="date"
            id="publishedTo"
            value={filters.publishedTo}
            onChange={(e) => handleChange('publishedTo', e.target.value)}
            className="filter-input"
          />
        </div>

        <div className="filter-item checkbox-item">
          <label htmlFor="ibmOnly" className="checkbox-label">
            <input
              type="checkbox"
              id="ibmOnly"
              checked={filters.ibmOnly}
              onChange={(e) => handleChange('ibmOnly', e.target.checked)}
              className="filter-checkbox"
            />
            <span>IBM-Related Only</span>
          </label>
        </div>

        <div className="filter-item">
          <button onClick={handleReset} className="reset-button">
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
}

export default FilterPanel;

// Made with Bob
