import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { Search, MapPin, Phone } from "lucide-react";
import "./search&filter.css";

function CommonSearch() {

    const location = useLocation();

    const { query, latitude, longitude } = location.state || {};

    const [searchQuery, setSearchQuery] = useState(query || "");
    const [suggestions, setSuggestions] = useState([]);
    const [results, setResults] = useState([]);

    const [loading, setLoading] = useState(false);
    const [suggestionLoading, setSuggestionLoading] = useState(false);

    const [error, setError] = useState("");
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [searchSubmitted, setSearchSubmitted] = useState(false);


    const getSearchUrl = () => {

        let url = `${import.meta.env.VITE_API_URL}/search/common?query=${encodeURIComponent(searchQuery.trim())}`;

        if (latitude != null && longitude != null) {
            url += `&latitude=${latitude}&longitude=${longitude}`;
        }

        return url;

    };


    useEffect(() => {

        if (!searchQuery.trim() || searchQuery.trim().length < 2) {

            setSuggestions([]);
            setShowSuggestions(false);
            setSuggestionLoading(false);

            return;

        }

        const timer = setTimeout(async () => {

            setSuggestionLoading(true);

            try {

                const response = await fetch(getSearchUrl());
                const data = await response.json();

                if (data.success) {

                    setSuggestions(data.results);

                } else {

                    setSuggestions([]);

                }

            } catch (error) {

                setSuggestions([]);

            } finally {

                setSuggestionLoading(false);

            }

        }, 300);

        return () => clearTimeout(timer);

    }, [searchQuery, latitude, longitude]);


    const handleSearch = async () => {

        if (!searchQuery.trim()) {
            return;
        }

        setShowSuggestions(false);
        setSearchSubmitted(true);
        setLoading(true);
        setError("");

        try {

            const response = await fetch(getSearchUrl());
            const data = await response.json();

            if (data.success) {

                setResults(data.results);

            } else {

                setResults([]);
                setError(data.message);

            }

        } catch (error) {

            setResults([]);
            setError("Unable to fetch search results");

        } finally {

            setLoading(false);

        }

    };


    const handleSuggestion = (item) => {

        setSearchQuery(item.name);
        setShowSuggestions(false);

    };


    return (

        <div className="common-search-page">

            <div className="common-search-container">

                <div className="search-header">

                    <h2>Search Medical Resources</h2>

                    <p>
                        Find hospitals, beds, blood, ambulances and doctors.
                    </p>

                    <div className="search-input-section">

                        <div className="search-input-wrapper">

                            <div className="search-input-box">

                                <Search size={20} className="search-icon" />

                                <input type="text" value={searchQuery}
                                    onChange={(e) => {

                                        setSearchQuery(e.target.value);
                                        setShowSuggestions(true);
                                        setSearchSubmitted(false);
                                        setResults([]);
                                        setError("");

                                    }}
                                    onKeyDown={(e) => {

                                        if (e.key === "Enter") {
                                            handleSearch();
                                        }

                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    placeholder="Search oxygen, ICU, blood group..."
                                />

                            </div>


                            {showSuggestions && searchQuery.trim().length >= 2 && (

                                <div className="search-suggestions">

                                    {suggestionLoading ? (

                                        <p className="no-suggestion">
                                            Searching...
                                        </p>

                                    ) : suggestions.length > 0 ? (

                                        suggestions.slice(0, 5).map((item, index) => (

                                            <div
                                                key={index}
                                                onMouseDown={() => handleSuggestion(item)}
                                                className="suggestion-item"
                                            >

                                                <div className="suggestion-name">
                                                    {item.name}
                                                </div>

                                                <div className="suggestion-details">
                                                    {item.category} | {item.hospital.hospitalName}
                                                </div>

                                            </div>

                                        ))

                                    ) : (

                                        <p className="no-suggestion">
                                            No suggestions found
                                        </p>

                                    )}

                                </div>

                            )}

                        </div>


                        <button onClick={handleSearch} className="search-button">
                            <Search size={18} />
                            Search
                        </button>

                    </div>

                </div>


                {searchSubmitted && (

                    <div className="search-results-section">

                        <div className="results-header">

                            <h3>Search Results</h3>

                            <span>
                                {results.length} results found
                            </span>

                        </div>


                        {loading && (

                            <div className="search-message">
                                Searching...
                            </div>

                        )}


                        {!loading && error && (

                            <div className="search-message error-message">
                                {error}
                            </div>

                        )}


                        {!loading && !error && results.length === 0 && (

                            <div className="empty-results">

                                <Search size={35} />

                                <h3>No Results Found</h3>

                                <p>
                                    Try searching with another name or keyword.
                                </p>

                            </div>

                        )}


                        {!loading && !error && results.map((item, index) => (

                            <div
                                key={index}
                                className="result-card"
                            >

                                <div className="result-main">

                                    <div className="result-information">

                                        <span className="result-category">
                                            {item.category}
                                        </span>

                                        <h3>{item.name}</h3>


                                        {item.specialization && (

                                            <p>
                                                Specialization: {item.specialization}
                                            </p>

                                        )}


                                        {item.driverName && (

                                            <p>
                                                Driver: {item.driverName}
                                            </p>

                                        )}


                                        {item.driverPhone && (

                                            <p>
                                                Driver Phone: {item.driverPhone}
                                            </p>

                                        )}


                                        {item.phone && (

                                            <p>
                                                <Phone size={14} />
                                                {item.phone}
                                            </p>

                                        )}


                                        {item.available !== undefined && (

                                            <p className="available-count">
                                                Available: {item.available}
                                            </p>

                                        )}

                                    </div>


                                    <div className="result-status">

                                        {item.status && (

                                            <span className={
                                                item.status === "Available" ? "available-status" : "unavailable-status"
                                            }>
                                                {item.status}
                                            </span>

                                        )}


                                        {item.distance !== undefined && (

                                            <p className="result-distance">
                                                {item.distance} km away
                                            </p>

                                        )}

                                    </div>

                                </div>


                                <div className="hospital-information">

                                    <h4>
                                        {item.hospital.hospitalName}
                                    </h4>

                                    <p>
                                        <MapPin size={14} />
                                        {item.hospital.hospitalAddress}
                                    </p>

                                    <p>
                                        <Phone size={14} />
                                        {item.hospital.hospitalPhone}
                                    </p>

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </div>

    );

}

export default CommonSearch;