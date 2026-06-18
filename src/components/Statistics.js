import React from 'react';
import './Statistics.css';

function Statistics({ metadata }) {
  if (!metadata) return null;

  return (
    <div className="statistics">
      <div className="stat-card">
        <div className="stat-value">{metadata.totalFetched || 0}</div>
        <div className="stat-label">Total Tenders Fetched</div>
      </div>
      
      <div className="stat-card highlight">
        <div className="stat-value">{metadata.filtered || metadata.ibmRelated || metadata.matchingSearch || 0}</div>
        <div className="stat-label">
          {metadata.ibmRelated !== undefined ? 'IBM-Related Tenders' :
           metadata.filtered !== undefined ? 'Filtered Results' : 'Matching Results'}
        </div>
      </div>

      {metadata.publishedDate && (
        <div className="stat-card">
          <div className="stat-value">
            {new Date(metadata.publishedDate).toLocaleDateString()}
          </div>
          <div className="stat-label">Last Updated</div>
        </div>
      )}

      {metadata.searchTerm && (
        <div className="stat-card">
          <div className="stat-value">"{metadata.searchTerm}"</div>
          <div className="stat-label">Search Term</div>
        </div>
      )}
    </div>
  );
}

export default Statistics;

// Made with Bob
