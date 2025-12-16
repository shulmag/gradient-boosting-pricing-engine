import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../App';
import { formatDateET } from '../utils/dateUtils';

const TRADE_TYPE_OPTIONS = [
  { key: 'dealer_dealer', text: 'Dealer-Dealer' },
  { key: 'dealer_buy', text: 'Dealer Buy' },
  { key: 'dealer_sell', text: 'Dealer Sell' },
];

const LIMIT_OPTIONS = [
  { value: 10, label: '10 results' },
  { value: 20, label: '20 results' },
  { value: 50, label: '50 results' },
  { value: 200, label: '200 results' }
];

function BlockchainPrices({ initialLimit = 10, publicKey}) {
  const [prices, setPrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [limit, setLimit] = useState(initialLimit);
  const [searchCusip, setSearchCusip] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearchMode, setIsSearchMode] = useState(false);

  useEffect(() => {
    if (!isSearchMode) {
      fetchBlockchainPrices();
    }
  }, [limit, isSearchMode]);

  const fetchBlockchainPrices = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/latest_prices`, {
        params: {
          limit: limit,
          public_key: publicKey
        }
      });
      if (response.data.status === 'success') {
        const sortedPrices = [...response.data.prices].sort(
          (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
        );
        setPrices(sortedPrices);
        console.log("Blockchain prices fetched");
      } else {
        throw new Error(response.data.message || 'Error fetching prices');
      }
    } catch (err) {
      setError(err.message || 'Error fetching blockchain prices');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchBlockchain = async () => {
    if (!searchCusip) return;
    
    try {
      setLoading(true);
      setIsSearchMode(true);
      const response = await axios.get(`${API_BASE_URL}/get_price/${searchCusip}`, {
        params: {
          public_key: publicKey
        }
      });
      console.log("Search results:", response.data);
      setSearchResults(response.data);
      setError(null);  
    } catch (err) {
      setError(err.response?.data?.message || `No results found for CUSIP ${searchCusip}`);
      setSearchResults(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClearSearch = () => {
    setSearchCusip('');
    setSearchResults(null);
    setIsSearchMode(false);
    setError(null);
  };

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-header bg-light d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">
          {isSearchMode && searchResults 
            ? `Search Results for ${searchResults.cusip}` 
            : "Latest Blockchain Prices"}
        </h5>
        
        {!isSearchMode && (
          <select
            className="form-select form-select-sm"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            style={{ width: 'auto' }}
          >
            {LIMIT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )}
        
        {isSearchMode && (
          <button 
            className="btn btn-sm btn-outline-secondary"
            onClick={handleClearSearch}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Back to All Prices
          </button>
        )}
      </div>
      
      <div className="card-body border-bottom">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-8">
            <label htmlFor="searchCusip" className="form-label">
              Search Historical Prices
              <i className="bi bi-info-circle ms-2" title="Enter a CUSIP to search blockchain prices"></i>
            </label>
            <input 
              id="searchCusip" 
              type="text" 
              className="form-control"
              placeholder="Enter CUSIP to search"
              value={searchCusip}
              onChange={(e) => setSearchCusip(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && searchCusip) {
                  handleSearchBlockchain();
                }
              }}
            />
          </div>
          <div className="col-12 col-md-4">
            <button 
              className="btn btn-secondary w-100"
              onClick={handleSearchBlockchain}
              disabled={!searchCusip || loading}
            >
              {loading ? (
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
              ) : (
                <i className="bi bi-search me-2"></i>
              )}
              Search Blockchain
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger mt-3" role="alert">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
          </div>
        )}
      </div>
      
      <div className="card-body">
        {loading ? (
          <div className="text-center">
            <div className="spinner-border text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : error ? (
          <div className="alert alert-danger" role="alert">{error}</div>
        ) : isSearchMode  ? (
          // Search Results Table
          <div>
            {searchResults.history && searchResults.history.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-striped table-hover">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Price</th>
                      <th>Amount</th>
                      <th>Trade Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.history.map((item) => (
                      <tr key={item.transaction_hash || Math.random()}>
                        <td>
                          {formatDateET(item.timestamp)}
                        </td>
                        <td>
                          ${item.price?.toFixed(3) || 'N/A'}
                        </td>
                        <td>
                          {item.amount?.toLocaleString() || 'N/A'}
                        </td> 
                        <td>
                          {item.trade_type
                            ? TRADE_TYPE_OPTIONS.find(
                                (opt) => opt.key === item.trade_type
                              )?.text || item.trade_type
                            : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="alert alert-info">
                <i className="bi bi-info-circle me-2"></i>
                No historical price data found for CUSIP {searchResults.cusip}
              </div>
            )}
          </div>
        ) : (
          prices.length === 0 ? (
            <div className="alert alert-info">
              <i className="bi bi-info-circle me-2"></i>
              No latest price data available
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover table-striped">
                <thead>
                  <tr>
                    <th>CUSIP</th>
                    <th>Date</th>
                    <th>Amount (000s)</th>
                    <th>Trade Type</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((price) => (
                    <tr key={price.cusip}>
                      <td>{price?.cusip || 'N/A'}</td>
                      <td>{price?.timestamp ? formatDateET(price.timestamp) : 'N/A'}</td>
                      <td>{price?.amount != null ? price.amount.toLocaleString() : 'N/A'}</td>
                      <td>
                        {price?.trade_type
                          ? TRADE_TYPE_OPTIONS.find((opt) => opt.key === price.trade_type)?.text || price.trade_type
                          : 'N/A'}
                      </td>
                      <td>{price?.price != null ? `$${price.price.toFixed(3)}` : 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default BlockchainPrices;