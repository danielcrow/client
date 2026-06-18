import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import './App.css';
import TenderList from './components/TenderList';
import SearchBar from './components/SearchBar';
import FilterPanel from './components/FilterPanel';
import Statistics from './components/Statistics';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

function App() {
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Initialize state from URL parameters
  const [tenders, setTenders] = useState([]);
  const [allTenders, setAllTenders] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [metadata, setMetadata] = useState(null);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [nextCursor, setNextCursor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [dataSource, setDataSource] = useState(searchParams.get('source') || 'scraper');
  const [filters, setFilters] = useState({
    limit: parseInt(searchParams.get('limit')) || 100,
    publishedFrom: searchParams.get('from') || '',
    publishedTo: searchParams.get('to') || '',
    buyer: searchParams.get('buyer') || '',
    ibmOnly: searchParams.get('ibm') === 'true'
  });
  const [autoLoading, setAutoLoading] = useState(false);
  const [autoLoadCount, setAutoLoadCount] = useState(3);

  // Update URL when state changes
  useEffect(() => {
    const params = new URLSearchParams();
    
    if (searchTerm) params.set('search', searchTerm);
    if (dataSource !== 'scraper') params.set('source', dataSource);
    if (filters.buyer) params.set('buyer', filters.buyer);
    if (filters.ibmOnly) params.set('ibm', 'true');
    if (filters.publishedFrom) params.set('from', filters.publishedFrom);
    if (filters.publishedTo) params.set('to', filters.publishedTo);
    if (filters.limit !== 100) params.set('limit', filters.limit.toString());
    
    setSearchParams(params, { replace: true });
  }, [searchTerm, dataSource, filters, setSearchParams]);

  const fetchTendersWithScraper = async (page = 1, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setAllTenders([]);
      setCurrentPage(1);
    }
    setError(null);
    
    try {
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('pageSize', 20);
      
      // Use search endpoint if there's a search term or buyer filter
      let endpoint = `${API_BASE_URL}/scraper/all`;
      if (searchTerm.trim()) {
        endpoint = `${API_BASE_URL}/scraper/search`;
        params.append('keyword', searchTerm.trim());
      } else if (filters.buyer) {
        endpoint = `${API_BASE_URL}/scraper/buyer/${encodeURIComponent(filters.buyer)}`;
      } else if (filters.ibmOnly) {
        endpoint = `${API_BASE_URL}/scraper/ibm`;
      }

      const response = await axios.get(`${endpoint}?${params.toString()}`);
      
      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to fetch tenders');
      }

      // Transform scraper data to match our format
      const tendersData = response.data.data.map(tender => ({
        id: tender.id,
        ocid: tender.id,
        title: tender.title,
        description: tender.description,
        value: tender.value ? { amount: tender.value } : null,
        status: tender.status,
        datePublished: tender.publishedDate,
        tenderPeriod: tender.closingDate ? { endDate: tender.closingDate } : null,
        classification: { description: tender.procurementStage },
        buyer: tender.buyerName ? { name: tender.buyerName } : null,
        location: tender.location,
        url: tender.link,
        source: 'scraper'
      }));

      // Append or replace tenders
      const updatedTenders = append ? [...allTenders, ...tendersData] : tendersData;
      setAllTenders(updatedTenders);
      setCurrentPage(page);
      
      // Extract unique buyers
      const uniqueBuyers = [...new Set(updatedTenders
        .filter(t => t.buyer?.name)
        .map(t => t.buyer.name)
      )].sort();
      setBuyers(uniqueBuyers);

      // Apply filters
      applyFilters(updatedTenders);
      
      setMetadata({
        totalFetched: updatedTenders.length,
        currentPage: page,
        hasMore: response.data.metadata?.hasNextPage || false,
        dataSource: 'scraper'
      });
    } catch (err) {
      setError(err.message || 'Failed to fetch tenders');
      console.error('Error fetching tenders with scraper:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchAllTenders = async (cursor = null, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setAllTenders([]);
      setNextCursor(null);
    }
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.publishedFrom) params.append('publishedFrom', filters.publishedFrom);
      if (filters.publishedTo) params.append('publishedTo', filters.publishedTo);
      if (cursor) params.append('cursor', cursor);

      const response = await axios.get(`${API_BASE_URL}/tenders/all?${params.toString()}`);
      
      // Extract tenders from OCDS format
      const tendersData = response.data.releases?.map(release => ({
        id: release.id,
        ocid: release.ocid,
        title: release.tender?.title,
        description: release.tender?.description,
        value: release.tender?.value,
        status: release.tender?.status,
        datePublished: release.tender?.datePublished,
        tenderPeriod: release.tender?.tenderPeriod,
        contractPeriod: release.tender?.contractPeriod,
        classification: release.tender?.classification,
        additionalClassifications: release.tender?.additionalClassifications,
        buyer: release.parties?.find(p => p.roles?.includes('buyer')) ? {
          name: release.parties.find(p => p.roles?.includes('buyer')).name,
          id: release.parties.find(p => p.roles?.includes('buyer')).id
        } : null,
        documents: release.tender?.documents,
        mainProcurementCategory: release.tender?.mainProcurementCategory,
        procurementMethod: release.tender?.procurementMethod,
        items: release.tender?.items,
        url: release.tender?.documents?.find(d => d.documentType === 'tenderNotice')?.url
      })) || [];

      // Append or replace tenders
      const updatedTenders = append ? [...allTenders, ...tendersData] : tendersData;
      setAllTenders(updatedTenders);
      
      // Extract cursor for next page
      const cursorMatch = response.data.links?.next?.match(/cursor=([^&]+)/);
      setNextCursor(cursorMatch ? cursorMatch[1] : null);
      
      // Extract unique buyers
      const uniqueBuyers = [...new Set(updatedTenders
        .filter(t => t.buyer?.name)
        .map(t => t.buyer.name)
      )].sort();
      setBuyers(uniqueBuyers);

      // Apply filters
      applyFilters(updatedTenders);
      
      setMetadata({
        totalFetched: updatedTenders.length,
        publishedDate: response.data.publishedDate,
        hasMore: !!cursorMatch
      });
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch tenders';
      
      // Handle cursor expiration gracefully
      if (errorMessage.includes('cursor must match')) {
        setError('API pagination expired. Please refresh the page or switch to Web Scraper mode for better search.');
        setNextCursor(null); // Clear invalid cursor
      } else {
        setError(errorMessage);
      }
      
      console.error('Error fetching tenders:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const fetchTenders = (pageOrCursor = null, append = false) => {
    if (dataSource === 'scraper') {
      const page = pageOrCursor || (append ? currentPage + 1 : 1);
      return fetchTendersWithScraper(page, append);
    } else {
      return fetchAllTenders(pageOrCursor, append);
    }
  };

  const loadMoreTenders = () => {
    if (!loadingMore) {
      if (dataSource === 'scraper') {
        fetchTendersWithScraper(currentPage + 1, true);
      } else if (nextCursor) {
        fetchAllTenders(nextCursor, true);
      }
    }
  };

  const autoLoadTenders = async (count = 3) => {
    setAutoLoading(true);
    
    if (dataSource === 'scraper') {
      for (let i = 0; i < count; i++) {
        try {
          await fetchTendersWithScraper(currentPage + i + 1, true);
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.error('Error in auto-load:', error);
          break;
        }
      }
    } else {
      let currentCursor = nextCursor;
      for (let i = 0; i < count && currentCursor; i++) {
        try {
          await fetchAllTenders(currentCursor, true);
          await new Promise(resolve => setTimeout(resolve, 500));
          currentCursor = nextCursor;
        } catch (error) {
          console.error('Error in auto-load:', error);
          break;
        }
      }
    }
    
    setAutoLoading(false);
  };

  const applyFilters = (tendersToFilter = allTenders) => {
    let filtered = [...tendersToFilter];

    // Filter by buyer
    if (filters.buyer) {
      filtered = filtered.filter(t => t.buyer?.name === filters.buyer);
    }

    // Filter by IBM keywords
    if (filters.ibmOnly) {
      const ibmKeywords = ['ibm', 'cloud computing', 'artificial intelligence', 'ai', 'machine learning',
        'data analytics', 'enterprise software', 'mainframe', 'watson', 'red hat', 'hybrid cloud'];
      
      filtered = filtered.filter(t => {
        const searchText = [
          t.title || '',
          t.description || '',
          t.classification?.description || ''
        ].join(' ').toLowerCase();
        
        return ibmKeywords.some(keyword => searchText.includes(keyword));
      });
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(t => {
        const searchText = [
          t.title || '',
          t.description || '',
          t.classification?.description || ''
        ].join(' ').toLowerCase();
        
        return searchText.includes(searchLower);
      });
    }

    setTenders(filtered);
    setMetadata(prev => ({
      ...prev,
      filtered: filtered.length,
      ibmRelated: filters.ibmOnly ? filtered.length : undefined
    }));
  };

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  useEffect(() => {
    fetchTenders();
  }, [dataSource, filters.limit, filters.publishedFrom, filters.publishedTo]);

  useEffect(() => {
    if (dataSource === 'scraper') {
      // For scraper, debounce search to avoid triggering on every keystroke
      const debounceTimer = setTimeout(() => {
        fetchTenders();
      }, 1000); // Wait 1 second after user stops typing
      
      return () => clearTimeout(debounceTimer);
    } else {
      // For API, just apply client-side filters (no debounce needed)
      applyFilters();
    }
  }, [filters.buyer, filters.ibmOnly, searchTerm]);

  return (
    <div className="App">
      <header className="App-header">
        <h1>🔍 UK Government Tender Finder</h1>
        <p className="subtitle">Discover government contracts and filter by buyer or IBM-related opportunities</p>
      </header>

      <main className="App-main">
        <div className="controls-section">
          <div className="data-source-selector">
            <label>
              <strong>Data Source:</strong>
              <select
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value)}
                className="data-source-select"
              >
                <option value="scraper">🤖 Web Scraper (Recommended - Full Search)</option>
                <option value="api">⚡ Direct API (Fast but Limited)</option>
              </select>
            </label>
            <div className="data-source-info">
              {dataSource === 'scraper' ? (
                <span className="info-badge scraper">
                  ✓ Full keyword search • Slower (5-15s) • Real-time data
                </span>
              ) : (
                <span className="info-badge api">
                  ⚠️ Limited search • Fast (1-2s) • May have pagination issues
                </span>
              )}
            </div>
          </div>
          
          <SearchBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            onSearch={handleSearch}
          />
          <FilterPanel
            filters={filters}
            setFilters={setFilters}
            buyers={buyers}
          />
        </div>

        {metadata && <Statistics metadata={metadata} />}

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {loading ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading tenders...</p>
          </div>
        ) : (
          <>
            <TenderList tenders={tenders} />
            {(metadata?.hasMore || nextCursor) && (
              <div className="load-more-section">
                <div className="load-more-buttons">
                  <button
                    onClick={loadMoreTenders}
                    disabled={loadingMore || autoLoading}
                    className="load-more-button"
                  >
                    {loadingMore ? 'Loading...' : `Load More (${metadata?.totalFetched || 0} loaded)`}
                  </button>
                  <button
                    onClick={() => autoLoadTenders(dataSource === 'scraper' ? 3 : 5)}
                    disabled={loadingMore || autoLoading}
                    className="load-more-button auto-load"
                  >
                    {autoLoading ? 'Auto-Loading...' :
                      dataSource === 'scraper' ? 'Auto-Load 3 Pages' : 'Auto-Load 500 More'}
                  </button>
                </div>
                <p className="load-more-hint">
                  {dataSource === 'scraper'
                    ? `Using web scraper • ${metadata?.totalFetched || 0} tenders loaded • ~10s per page`
                    : `Load more to find specific buyers like DVLA • Currently showing ${metadata?.totalFetched || 0} tenders`
                  }
                </p>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="App-footer">
        <p>Data source: <a href="https://www.contractsfinder.service.gov.uk" target="_blank" rel="noopener noreferrer">Contracts Finder</a></p>
        <p>Built with React • Node.js • Express</p>
      </footer>
    </div>
  );
}

export default App;

// Made with Bob
