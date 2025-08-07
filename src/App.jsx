import { useState } from 'react';
import './App.css';

const loadingMessages = [
  'Revving up the engines…',
  'Scanning the lots…',
  'Checking VINs…',
  'Polishing the chrome…',
  'Rolling out the best deals…',
];

function App() {
  const [query, setQuery] = useState('');
  const [userZip, setUserZip] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedCar, setSelectedCar] = useState(null);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [loadingInterval, setLoadingInterval] = useState(null);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [imageIndexes, setImageIndexes] = useState({});
  
  // Filter and sort states
  const [filters, setFilters] = useState({
    priceMin: '',
    priceMax: '',
    yearMin: '',
    yearMax: '',
    make: '',
    model: '',
    hasImages: false,
    hasVIN: false,
    hasShipping: false,
    distanceMin: '',
    distanceMax: '',
    totalPriceMin: '',
    totalPriceMax: '',
    mileageMin: '',
    mileageMax: '',
    titleStatus: '',
    postedDateMin: '',
    postedDateMax: ''
  });
  const [sortBy, setSortBy] = useState('price-asc');
  const [showFilters, setShowFilters] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResults(null);
    setLoadingMsgIdx(0);
    // Reset filters when new search
    setFilters({
      priceMin: '',
      priceMax: '',
      yearMin: '',
      yearMax: '',
      make: '',
      model: '',
      hasImages: false,
      hasVIN: false,
      hasShipping: false,
      distanceMin: '',
      distanceMax: '',
      totalPriceMin: '',
      totalPriceMax: '',
      mileageMin: '',
      mileageMax: '',
      titleStatus: '',
      postedDateMin: '',
      postedDateMax: ''
    });
    setSortBy('price-asc');
    // Animate loading messages
    const interval = setInterval(() => {
      setLoadingMsgIdx((idx) => (idx + 1) % loadingMessages.length);
    }, 1200);
    setLoadingInterval(interval);
    try {
      const res = await fetch('https://wjczozizookftwy4dpvobzhmnu0gxpvu.lambda-url.us-east-1.on.aws/find-cars', {
        method: 'POST',
        headers: {"origin": "http://localhost:5173"},
        body: JSON.stringify({ description: query, user_zip: userZip })
      });
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      setResults(data);
    } catch (err) {
      setError('Failed to fetch results.');
    } finally {
      setLoading(false);
      clearInterval(interval);
      setLoadingInterval(null);
    }
  };

  function capitalizeFirstLetter(str) {
    console.log(str)
    if (typeof str !== 'string' || str.length === 0) {
      return str; // Handle non-string or empty inputs
    }
    var ret = '';
    var splitt = str.split(' ');
    console.log(splitt)
    for(var strn of splitt) {
      console.log(strn)
     ret += strn.charAt(0).toUpperCase() + strn.slice(1) +" ";
    }
    return ret;
  }

  const handleCardClick = (car) => {
    setSelectedCar(car);
  };

  const closeModal = () => {
    setSelectedCar(null);
  };

  const handleCardHover = (cardId, hasImages) => {
    if (hasImages) {
      setHoveredCard(cardId);
      // Start image rotation
      const interval = setInterval(() => {
        setImageIndexes(prev => ({
          ...prev,
          [cardId]: ((prev[cardId] || 0) + 1) % 3 // Show max 3 images
        }));
      }, 2000); // Change image every 2 seconds
      
      // Store interval for cleanup
      setTimeout(() => {
        clearInterval(interval);
      }, 6000); // Stop after 6 seconds (3 images * 2 seconds)
    }
  };

  const handleCardLeave = () => {
    setHoveredCard(null);
  };

  const getCurrentImage = (car, cardId) => {
    if (!car.images || car.images.length === 0) return null;
    const currentIndex = imageIndexes[cardId] || 0;
    return car.images[currentIndex % car.images.length];
  };

  // Filter and sort functions
  const applyFilters = (listings) => {
    return listings.filter(car => {
      // Price filters
      if (filters.priceMin && car.price < parseInt(filters.priceMin)) return false;
      if (filters.priceMax && car.price > parseInt(filters.priceMax)) return false;
      // Total price filters
      const totalPrice = car.price + (car.shipping_quote && typeof car.shipping_quote.cost === 'number' ? car.shipping_quote.cost : 0);
      if (filters.totalPriceMin && totalPrice < parseInt(filters.totalPriceMin)) return false;
      if (filters.totalPriceMax && totalPrice > parseInt(filters.totalPriceMax)) return false;
      // Distance filters
      const distance = car.shipping_quote && typeof car.shipping_quote.distance === 'number' ? car.shipping_quote.distance : null;
      if (filters.distanceMin && (distance === null || distance < parseInt(filters.distanceMin))) return false;
      if (filters.distanceMax && (distance === null || distance > parseInt(filters.distanceMax))) return false;
      // Year filters
      if (filters.yearMin && car.year < parseInt(filters.yearMin)) return false;
      if (filters.yearMax && car.year > parseInt(filters.yearMax)) return false;
      // Make filter
      if (filters.make && !car.make.toLowerCase().includes(filters.make.toLowerCase())) return false;
      // Model filter
      if (filters.model && !car.model.toLowerCase().includes(filters.model.toLowerCase())) return false;
      // Has images filter
      if (filters.hasImages && (!car.images || car.images.length === 0)) return false;
      // Has VIN filter
      if (filters.hasVIN && !car.vin) return false;
      // Has shipping filter
      if (filters.hasShipping && !car.shipping_quote) return false;
      // Mileage filters
      if (car.mileage) {
        const mileage = parseInt(car.mileage.replace(/,/g, ''));
        if (filters.mileageMin && mileage < parseInt(filters.mileageMin)) return false;
        if (filters.mileageMax && mileage > parseInt(filters.mileageMax)) return false;
      }
      // Title status filter
      if (filters.titleStatus && car.title_status && !car.title_status.toLowerCase().includes(filters.titleStatus.toLowerCase())) return false;
      // Posted date filters
      if (car.posted_date) {
        const postedDate = new Date(car.posted_date);
        if (filters.postedDateMin) {
          const minDate = new Date(filters.postedDateMin);
          if (postedDate < minDate) return false;
        }
        if (filters.postedDateMax) {
          const maxDate = new Date(filters.postedDateMax);
          if (postedDate > maxDate) return false;
        }
      }
      return true;
    });
  };

  const applySorting = (listings) => {
    const sorted = [...listings];
    switch (sortBy) {
      case 'price-asc':
        return sorted.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return sorted.sort((a, b) => b.price - a.price);
      case 'totalprice-asc':
        return sorted.sort((a, b) => {
          const aTotal = a.price + (a.shipping_quote && typeof a.shipping_quote.cost === 'number' ? a.shipping_quote.cost : 0);
          const bTotal = b.price + (b.shipping_quote && typeof b.shipping_quote.cost === 'number' ? b.shipping_quote.cost : 0);
          return aTotal - bTotal;
        });
      case 'totalprice-desc':
        return sorted.sort((a, b) => {
          const aTotal = a.price + (a.shipping_quote && typeof a.shipping_quote.cost === 'number' ? a.shipping_quote.cost : 0);
          const bTotal = b.price + (b.shipping_quote && typeof b.shipping_quote.cost === 'number' ? b.shipping_quote.cost : 0);
          return bTotal - aTotal;
        });
      case 'year-asc':
        return sorted.sort((a, b) => a.year - b.year);
      case 'year-desc':
        return sorted.sort((a, b) => b.year - a.year);
      case 'make-asc':
        return sorted.sort((a, b) => a.make.localeCompare(b.make));
      case 'make-desc':
        return sorted.sort((a, b) => b.make.localeCompare(a.make));
      case 'distance-asc':
        return sorted.sort((a, b) => {
          const aDist = a.shipping_quote && typeof a.shipping_quote.distance === 'number' ? a.shipping_quote.distance : Infinity;
          const bDist = b.shipping_quote && typeof b.shipping_quote.distance === 'number' ? b.shipping_quote.distance : Infinity;
          return aDist - bDist;
        });
      case 'distance-desc':
        return sorted.sort((a, b) => {
          const aDist = a.shipping_quote && typeof a.shipping_quote.distance === 'number' ? a.shipping_quote.distance : -Infinity;
          const bDist = b.shipping_quote && typeof b.shipping_quote.distance === 'number' ? b.shipping_quote.distance : -Infinity;
          return bDist - aDist;
        });
      case 'mileage-asc':
        return sorted.sort((a, b) => {
          const aMileage = a.mileage ? parseInt(a.mileage.replace(/,/g, '')) : Infinity;
          const bMileage = b.mileage ? parseInt(b.mileage.replace(/,/g, '')) : Infinity;
          return aMileage - bMileage;
        });
      case 'mileage-desc':
        return sorted.sort((a, b) => {
          const aMileage = a.mileage ? parseInt(a.mileage.replace(/,/g, '')) : -Infinity;
          const bMileage = b.mileage ? parseInt(b.mileage.replace(/,/g, '')) : -Infinity;
          return bMileage - aMileage;
        });
      case 'posted-asc':
        return sorted.sort((a, b) => {
          const aDate = a.posted_date ? new Date(a.posted_date) : new Date(0);
          const bDate = b.posted_date ? new Date(b.posted_date) : new Date(0);
          return aDate - bDate;
        });
      case 'posted-desc':
        return sorted.sort((a, b) => {
          const aDate = a.posted_date ? new Date(a.posted_date) : new Date(0);
          const bDate = b.posted_date ? new Date(b.posted_date) : new Date(0);
          return bDate - aDate;
        });
      default:
        return sorted;
    }
  };

  const getFilteredAndSortedResults = () => {
    if (!results || !results.listings) return [];
    const filtered = applyFilters(results.listings);
    return applySorting(filtered);
  };

  const clearFilters = () => {
    setFilters({
      priceMin: '',
      priceMax: '',
      yearMin: '',
      yearMax: '',
      make: '',
      model: '',
      hasImages: false,
      hasVIN: false,
      hasShipping: false,
      distanceMin: '',
      distanceMax: '',
      totalPriceMin: '',
      totalPriceMax: '',
      mileageMin: '',
      mileageMax: '',
      titleStatus: '',
      postedDateMin: '',
      postedDateMax: ''
    });
  };

  const filteredResults = getFilteredAndSortedResults();

  return (
    <div className="container">
      <h1>AI Used Car FSBO Finder</h1>
      <form onSubmit={handleSubmit} className="search-form">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Describe the car you're looking for..."
          className="search-input"
        />
        <input
          type="text"
          value={userZip}
          onChange={e => setUserZip(e.target.value)}
          placeholder="Your ZIP code"
          className="search-input"
          style={{ width: 120 }}
          maxLength={10}
        />
        <button type="submit" className="search-btn" disabled={loading || !query.trim() || !userZip.trim()}>
          Search
        </button>
      </form>
      {loading && (
        <div className="exciting-loading">
          <div className="spinner"></div>
          <div className="loading-msg">{loadingMessages[loadingMsgIdx]}</div>
        </div>
      )}
      {error && <div className="error">{error}</div>}
      {results && (
        <div className="results">
          <div className="results-header">
            <h2>Results ({filteredResults.length} of {results.total_listings_found})</h2>
            <div className="results-controls">
              <button 
                className={`filter-toggle ${showFilters ? 'active' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
              >
                🔍 Filters {showFilters ? '▼' : '▶'}
              </button>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="totalprice-asc">Total Price: Low to High</option>
                <option value="totalprice-desc">Total Price: High to Low</option>
                <option value="year-asc">Year: Oldest First</option>
                <option value="year-desc">Year: Newest First</option>
                <option value="make-asc">Make: A-Z</option>
                <option value="make-desc">Make: Z-A</option>
                <option value="distance-asc">Distance: Closest First</option>
                <option value="distance-desc">Distance: Farthest First</option>
                <option value="mileage-asc">Mileage: Low to High</option>
                <option value="mileage-desc">Mileage: High to Low</option>
                <option value="posted-asc">Posted: Oldest First</option>
                <option value="posted-desc">Posted: Newest First</option>
              </select>
            </div>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="filters-panel">
              <div className="filters-grid">
                {/* Price Range */}
                <div className="filter-group">
                  <label>Price Range</label>
                  <div className="price-inputs">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.priceMin}
                      onChange={(e) => setFilters({...filters, priceMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.priceMax}
                      onChange={(e) => setFilters({...filters, priceMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>
                {/* Total Price Range */}
                <div className="filter-group">
                  <label>Total Price (Car + Shipping)</label>
                  <div className="price-inputs">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.totalPriceMin}
                      onChange={(e) => setFilters({...filters, totalPriceMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.totalPriceMax}
                      onChange={(e) => setFilters({...filters, totalPriceMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>
                {/* Distance Range */}
                <div className="filter-group">
                  <label>Distance (miles)</label>
                  <div className="price-inputs">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.distanceMin}
                      onChange={(e) => setFilters({...filters, distanceMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.distanceMax}
                      onChange={(e) => setFilters({...filters, distanceMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Year Range</label>
                  <div className="year-inputs">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.yearMin}
                      onChange={(e) => setFilters({...filters, yearMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.yearMax}
                      onChange={(e) => setFilters({...filters, yearMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Make</label>
                  <input
                    type="text"
                    placeholder="e.g., Toyota"
                    value={filters.make}
                    onChange={(e) => setFilters({...filters, make: e.target.value})}
                    className="filter-input"
                  />
                </div>

                <div className="filter-group">
                  <label>Model</label>
                  <input
                    type="text"
                    placeholder="e.g., Camry"
                    value={filters.model}
                    onChange={(e) => setFilters({...filters, model: e.target.value})}
                    className="filter-input"
                  />
                </div>

                <div className="filter-group">
                  <label>Mileage Range</label>
                  <div className="price-inputs">
                    <input
                      type="number"
                      placeholder="Min"
                      value={filters.mileageMin}
                      onChange={(e) => setFilters({...filters, mileageMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="number"
                      placeholder="Max"
                      value={filters.mileageMax}
                      onChange={(e) => setFilters({...filters, mileageMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Title Status</label>
                  <input
                    type="text"
                    placeholder="e.g., clean, salvage"
                    value={filters.titleStatus}
                    onChange={(e) => setFilters({...filters, titleStatus: e.target.value})}
                    className="filter-input"
                  />
                </div>

                <div className="filter-group">
                  <label>Posted Date Range</label>
                  <div className="date-inputs">
                    <input
                      type="date"
                      value={filters.postedDateMin}
                      onChange={(e) => setFilters({...filters, postedDateMin: e.target.value})}
                      className="filter-input"
                    />
                    <span>-</span>
                    <input
                      type="date"
                      value={filters.postedDateMax}
                      onChange={(e) => setFilters({...filters, postedDateMax: e.target.value})}
                      className="filter-input"
                    />
                  </div>
                </div>

                <div className="filter-group">
                  <label>Features</label>
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.hasImages}
                        onChange={(e) => setFilters({...filters, hasImages: e.target.checked})}
                      />
                      Has Images
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.hasVIN}
                        onChange={(e) => setFilters({...filters, hasVIN: e.target.checked})}
                      />
                      Has VIN
                    </label>
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={filters.hasShipping}
                        onChange={(e) => setFilters({...filters, hasShipping: e.target.checked})}
                      />
                      Has Shipping
                    </label>
                  </div>
                </div>
              </div>

              <div className="filters-actions">
                <button onClick={clearFilters} className="clear-filters-btn">
                  Clear All Filters
                </button>
              </div>
            </div>
          )}
          
          {/* Recommendations Section */}
          {results.search_recommendations && results.search_recommendations.length > 0 && (
            <div className="recommendations-section">
              <h3>💡 Smart Recommendations</h3>
              <p className="recommendations-subtitle">Based on your search, here are some great options to consider:</p>
              <div className="recommendations-grid">
                {results.search_recommendations.map((rec, idx) => (
                  <div key={idx} className="recommendation-card">
                    <div className="recommendation-header">
                      <h4>{capitalizeFirstLetter(rec.make)} {capitalizeFirstLetter(rec.model)}</h4>
                      <div className="recommendation-price-range">
                        ${rec.price_range.min.toLocaleString()} - ${rec.price_range.max.toLocaleString()}
                      </div>
                    </div>
                    <div className="recommendation-details">
                      <div className="recommendation-year">
                        {rec.year_range.min} - {rec.year_range.max}
                      </div>
                      <div className="recommendation-size">
                        <span className={`size-badge ${rec.car_size}`}>
                          {rec.car_size.charAt(0).toUpperCase() + rec.car_size.slice(1)}
                        </span>
                      </div>
                    </div>
                    <div className="recommendation-features">
                      {rec.key_features.map((feature, featureIdx) => (
                        <span key={featureIdx} className="feature-tag">{feature}</span>
                      ))}
                    </div>
                    {rec.craigslist_links && rec.craigslist_links.length > 0 && (
                      <div className="recommendation-links">
                        <a 
                          href={rec.craigslist_links[0]} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="recommendation-link"
                        >
                          🔍 Search on Craigslist
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="cards">
            {filteredResults.length === 0 ? (
              <div className="no-results">
                <div className="no-results-icon">🚗</div>
                <h3>No cars match your filters</h3>
                <p>Try adjusting your search criteria or clearing some filters</p>
                <button onClick={clearFilters} className="clear-filters-btn">
                  Clear All Filters
                </button>
              </div>
            ) : (
              filteredResults.map((car, idx) => {
                const isRecommended = results.recommended_listing_id && car.link === results.recommended_listing_id;
                return (
                  <div 
                    className={`car-card${isRecommended ? ' recommended-card' : ''}`}
                    key={car.link + idx} 
                    onClick={() => handleCardClick(car)} 
                    tabIndex={0}
                    onMouseEnter={() => handleCardHover(car.link + idx, car.images && car.images.length > 0)}
                    onMouseLeave={handleCardLeave}
                  >
                    {isRecommended && (
                      <div className="recommended-badge">⭐ Recommended</div>
                    )}
                    <div className="card-image-container">
                      {car.images && car.images.length > 0 ? (
                        <>
                          <img 
                            src={getCurrentImage(car, car.link + idx).replace('50x50c', '1200x900')} 
                            alt={`${car.year} ${car.make} ${car.model}`} 
                            className="card-main-image" 
                          />
                          {car.images.length > 1 && (
                            <div className="image-indicators">
                              {car.images.slice(0, 3).map((_, imgIdx) => (
                                <div 
                                  key={imgIdx}
                                  className={`image-indicator ${(imageIndexes[car.link + idx] || 0) === imgIdx ? 'active' : ''}`}
                                />
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="card-placeholder">
                          <span>🚗</span>
                          <p>No Image Available</p>
                        </div>
                      )}
                      <div className="card-price-badge">
                        ${car.price}
                      </div>
                      {car.images && car.images.length > 1 && (
                        <div className="card-image-count">
                          {imageIndexes[car.link + idx] + 1 || 1}/{Math.min(car.images.length, 3)}
                        </div>
                      )}
                    </div>
                    <div className="card-content">
                      <h3 className="card-title">
                        <a href={car.link} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                          {car.year} {capitalizeFirstLetter(car.make)} {capitalizeFirstLetter(car.model)}
                        </a>
                      </h3>
                      {/* Vehicle Location */}
                      <div className="card-location">
                        <span className="location-icon">📍</span>
                        {car.city && car.state ? (
                          <span>{car.city}, {car.state}</span>
                        ) : car.zip ? (
                          <span>ZIP: {car.zip}</span>
                        ) : (
                          <span>Location unknown</span>
                        )}
                      </div>
                      {/* Recommendation Reason */}
                      {isRecommended && results.recommendation_reason && (
                        <div className="recommendation-reason">
                          <span className="reason-label">Why recommended:</span>
                          <span className="reason-text">{results.recommendation_reason}</span>
                        </div>
                      )}
                      <div className="card-details">
                        {car.shipping_quote && (
                          <div className="detail-item">
                            <span className="detail-icon">🚚</span>
                            <span>~${car.shipping_quote.cost} / {car.shipping_quote.distance}mi</span>
                          </div>
                        )}
                        {car.vin && (
                          <div className="detail-item">
                            <span className="detail-icon">🔍</span>
                            <span>VIN: {car.vin}</span>
                          </div>
                        )}
                        {car.mileage && (
                          <div className="detail-item">
                            <span className="detail-icon">🛣️</span>
                            <span>{car.mileage} miles</span>
                          </div>
                        )}
                        {car.title_status && (
                          <div className="detail-item">
                            <span className="detail-icon">📋</span>
                            <span>Title: {car.title_status.trim()}</span>
                          </div>
                        )}
                      </div>
                      <p className="card-description">
                        {car.description.slice(0, 120)}{car.description.length > 120 ? '…' : ''}
                      </p>
                      <div className="card-actions">
                        <button className="view-details-btn">View Details</button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
      {selectedCar && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>&times;</button>
            
            <div className="modal-header">
              <div className="modal-title-section">
                <h2 className="modal-title">
                  {selectedCar.year} {capitalizeFirstLetter(selectedCar.make)} {capitalizeFirstLetter(selectedCar.model)}
                </h2>
                <div className="modal-price">${selectedCar.price}</div>
              </div>
              {/* Vehicle Location */}
              <div className="modal-location">
                <span className="location-icon">📍</span>
                {selectedCar.city && selectedCar.state ? (
                  <span>{selectedCar.city}, {selectedCar.state}</span>
                ) : selectedCar.zip ? (
                  <span>ZIP: {selectedCar.zip}</span>
                ) : (
                  <span>Location unknown</span>
                )}
              </div>
            </div>

            <div className="modal-content">
              {selectedCar.images && selectedCar.images.length > 0 && (
                <div className="modal-image-gallery">
                  <div className="modal-main-image">
                    <img src={selectedCar.images[0].replace('50x50c', '1200x900') } alt="Car" className="gallery-main-img" />
                  </div>
                  {selectedCar.images.length > 1 && (
                    <div className="modal-thumbnails">
                      {selectedCar.images.slice(0, 6).map((img, i) => (
                        <img 
                          src={img.replace('50x50c', '1200x900')} 
                          alt={`Car view ${i + 1}`} 
                          key={i} 
                          className="gallery-thumbnail"
                          onClick={() => {
                            const mainImg = document.querySelector('.gallery-main-img');
                            if (mainImg) mainImg.src = img.replace('50x50c', '1200x900');
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="modal-details">
                <div className="detail-grid">
                  {selectedCar.shipping_quote && (
                    <div className="detail-card">
                      <div className="detail-icon">🚚</div>
                      <div className="detail-content">
                        <div className="detail-label">Shipping</div>
                        <div className="detail-value">~${selectedCar.shipping_quote.cost}</div>
                        <div className="detail-subtitle">{selectedCar.shipping_quote.distance} miles</div>
                      </div>
                    </div>
                  )}
                  
                  {selectedCar.vin && (
                    <div className="detail-card">
                      <div className="detail-icon">🔍</div>
                      <div className="detail-content">
                        <div className="detail-label">VIN</div>
                        <div className="detail-value">{selectedCar.vin}</div>
                      </div>
              </div>
            )}

                  <div className="detail-card">
                    <div className="detail-icon">📅</div>
                    <div className="detail-content">
                      <div className="detail-label">Year</div>
                      <div className="detail-value">{selectedCar.year}</div>
                    </div>
                  </div>

                  <div className="detail-card">
                    <div className="detail-icon">🏭</div>
                    <div className="detail-content">
                      <div className="detail-label">Make</div>
                      <div className="detail-value">{capitalizeFirstLetter(selectedCar.make)}</div>
                    </div>
                  </div>

                  {selectedCar.mileage && (
                    <div className="detail-card">
                      <div className="detail-icon">🛣️</div>
                      <div className="detail-content">
                        <div className="detail-label">Mileage</div>
                        <div className="detail-value">{selectedCar.mileage}</div>
                      </div>
                    </div>
                  )}

                  {selectedCar.title_status && (
                    <div className="detail-card">
                      <div className="detail-icon">📋</div>
                      <div className="detail-content">
                        <div className="detail-label">Title Status</div>
                        <div className="detail-value">{selectedCar.title_status.trim()}</div>
                      </div>
                    </div>
                  )}

                  {selectedCar.posted_date && (
                    <div className="detail-card">
                      <div className="detail-icon">📅</div>
                      <div className="detail-content">
                        <div className="detail-label">Posted</div>
                        <div className="detail-value">{new Date(selectedCar.posted_date).toLocaleDateString()}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="modal-description">
                  <h3>Description</h3>
                  <p>{selectedCar.description}</p>
                </div>

            {selectedCar.specs && Object.keys(selectedCar.specs).length > 0 && (
                  <div className="modal-specs">
                    <h3>Specifications</h3>
                    <div className="specs-grid">
                  {Object.entries(selectedCar.specs).map(([k, v]) => (
                        <div key={k} className="spec-item">
                          <span className="spec-label">{k}:</span>
                          <span className="spec-value">{v}</span>
                        </div>
                  ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <a href={selectedCar.link} target="_blank" rel="noopener noreferrer" className="modal-link">
                <span>View on Craigslist</span>
                <span className="link-arrow">→</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
