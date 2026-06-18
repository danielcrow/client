import React from 'react';
import TenderCard from './TenderCard';
import './TenderList.css';

function TenderList({ tenders }) {
  if (!tenders || tenders.length === 0) {
    return (
      <div className="no-results">
        <h2>No tenders found</h2>
        <p>Try adjusting your search criteria or filters.</p>
      </div>
    );
  }

  return (
    <div className="tender-list">
      <h2 className="tender-list-title">
        Found {tenders.length} tender{tenders.length !== 1 ? 's' : ''}
      </h2>
      <div className="tender-grid">
        {tenders.map((tender) => (
          <TenderCard key={tender.id} tender={tender} />
        ))}
      </div>
    </div>
  );
}

export default TenderList;

// Made with Bob
