import React, { useState } from 'react';
import { format } from 'date-fns';
import './TenderCard.css';

function TenderCard({ tender }) {
  const [expanded, setExpanded] = useState(false);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'dd MMM yyyy');
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (value) => {
    if (!value || !value.amount) return 'Not specified';
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: value.currency || 'GBP'
    }).format(value.amount);
  };

  const truncateText = (text, maxLength = 200) => {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="tender-card">
      <div className="tender-header">
        <h3 className="tender-title">{tender.title}</h3>
        <span className={`tender-status status-${tender.status}`}>
          {tender.status}
        </span>
      </div>

      <div className="tender-meta">
        {tender.buyer && (
          <div className="meta-item">
            <span className="meta-label">Buyer:</span>
            <span className="meta-value">{tender.buyer.name}</span>
          </div>
        )}
        
        <div className="meta-item">
          <span className="meta-label">Value:</span>
          <span className="meta-value">{formatCurrency(tender.value)}</span>
        </div>

        <div className="meta-item">
          <span className="meta-label">Published:</span>
          <span className="meta-value">{formatDate(tender.datePublished)}</span>
        </div>

        {tender.tenderPeriod?.endDate && (
          <div className="meta-item">
            <span className="meta-label">Deadline:</span>
            <span className="meta-value deadline">
              {formatDate(tender.tenderPeriod.endDate)}
            </span>
          </div>
        )}
      </div>

      {tender.classification && (
        <div className="tender-classification">
          <span className="classification-badge">
            {tender.classification.id}: {tender.classification.description}
          </span>
        </div>
      )}

      <div className="tender-description">
        <p>
          {expanded 
            ? tender.description 
            : truncateText(tender.description, 200)
          }
        </p>
        {tender.description && tender.description.length > 200 && (
          <button 
            className="expand-button"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      {tender.mainProcurementCategory && (
        <div className="tender-category">
          <span className="category-badge">
            {tender.mainProcurementCategory}
          </span>
        </div>
      )}

      <div className="tender-actions">
        {tender.url && (
          <a 
            href={tender.url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="view-button"
          >
            View Full Details →
          </a>
        )}
      </div>
    </div>
  );
}

export default TenderCard;

// Made with Bob
