
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Hospital, MapPin, Clock, Navigation, X } from "lucide-react";

import { APIProvider, Map, AdvancedMarker, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";

import "./nearbyHospital_UI.css";

function calculateDistance(lat1, lon1, lat2, lon2) {

    const R = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

function RouteDisplay({ userLocation, destination, setRouteInfo, setRouteLoading, setRouteError}) {

    const map = useMap();
    const routesLibrary = useMapsLibrary("routes");

    useEffect(() => {
        if (!map || !routesLibrary || !destination || !userLocation) { return; }

        let cancelled = false;
        let polylines = [];

        const getRoute = async () => {

            setRouteLoading(true);
            setRouteError("");
            setRouteInfo(null);

            try {

                const { Route } = routesLibrary;

                const result = await Route.computeRoutes({

                    origin: userLocation,

                    destination: {
                        lat: destination.hospitalLocation.coordinates[1],
                        lng: destination.hospitalLocation.coordinates[0]
                    },

                    travelMode: "DRIVING",

                    routingPreference: "TRAFFIC_UNAWARE",

                    fields: [
                        "path",
                        "distanceMeters",
                        "durationMillis",
                        "viewport"
                    ]

                });

                if (cancelled) {
                    return;
                }

                if (!result.routes || result.routes.length === 0) {
                    setRouteError("No driving route found.");
                    return;
                }

                const route = result.routes[0];

                polylines = route.createPolylines();

                polylines.forEach((line) => {
                    line.setMap(map);
                });

                if (route.viewport) {
                    map.fitBounds(route.viewport);
                }

                const distance = ( route.distanceMeters / 1000 ).toFixed(1);

                const totalMinutes = Math.ceil( route.durationMillis / 60000 );

                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;

                let duration = "";

                if (hours > 0) {
                    duration = `${hours} hr ${minutes} min`;
                } else {
                    duration = `${minutes} min`;
                }

                const arrivalTime = new Date( Date.now() + route.durationMillis );

                const arrival = arrivalTime.toLocaleTimeString(
                    "en-BD",
                    {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true
                    }
                );

                setRouteInfo({distance, duration, arrival });

            } catch (error) {

                if (!cancelled) {
                    setRouteError("Unable to calculate driving route.");
                }

            } finally {
                if (!cancelled) {
                    setRouteLoading(false);
                }
            }
        };

        getRoute();

        return () => {

            cancelled = true;

            polylines.forEach((line) => {
                line.setMap(null);
            });

        };

    }, [ map, routesLibrary, destination, userLocation, setRouteInfo, setRouteLoading, setRouteError ]);
    return null;
}

function NearbyHospitals() {

    const [hospitals, setHospitals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [userLocation, setUserLocation] = useState(null);

    const [selectedHospital, setSelectedHospital] = useState(null);
    const [routeHospital, setRouteHospital] = useState(null);

    const [routeInfo, setRouteInfo] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState("");

    const navigate = useNavigate();

    const getNearbyHospitals = () => {

        setLoading(true);
        setError("");

        navigator.geolocation.getCurrentPosition(

            async (position) => {

                const userLatitude = position.coords.latitude;
                const userLongitude = position.coords.longitude;

                const currentLocation = {
                    lat: userLatitude,
                    lng: userLongitude
                };

                setUserLocation(currentLocation);

                try {

                    const response = await fetch(
                        `${import.meta.env.VITE_API_URL}/hospital/approved`
                    );

                    const data = await response.json();

                    if (data.success) {

                        const nearbyList = data.hospitals
                            .filter((hospital) =>
                                hospital.hospitalLocation && hospital.hospitalLocation.coordinates
                            )
                            .map((hospital) => {

                                const coordinates = hospital.hospitalLocation.coordinates;

                                const hospitalLongitude = coordinates[0];
                                const hospitalLatitude = coordinates[1];

                                const distance = calculateDistance( userLatitude, userLongitude, hospitalLatitude, hospitalLongitude );

                                return { ...hospital, distance };
                            });

                        nearbyList.sort(
                            (a, b) => a.distance - b.distance
                        );

                        setHospitals(nearbyList);

                    } else {

                        setError("Unable to fetch hospitals.");

                    }

                } catch (error) {

                    setError("Something went wrong. Please try again.");

                } finally {

                    setLoading(false);

                }

            },

            () => {

                setError("Please allow location access to find nearby hospitals.");
                setLoading(false);

            }

        );

    };

    useEffect(() => {
        getNearbyHospitals();
    }, []);

    const showHospital = (hospital) => {

        setSelectedHospital(hospital);

        setRouteHospital(null);
        setRouteInfo(null);
        setRouteError("");

    };

    const showRoute = () => {

        setRouteHospital(selectedHospital);

        setRouteInfo(null);
        setRouteError("");

    };

    const clearRoute = () => {

        setRouteHospital(null);
        setRouteInfo(null);
        setRouteError("");

    };

    return (

        <section className="nearby-page">

            <div className="nearby-container">

                <div className="nearby-header">

                    <h1>Nearby Hospitals</h1>

                    <p>
                        Find hospitals near your current location.
                    </p>

                </div>

                {loading && (
                    <div className="nearby-message">
                        Finding nearby hospitals...
                    </div>
                )}

                {error && (
                    <div className="nearby-error">

                        <p>{error}</p>

                        <button onClick={getNearbyHospitals}>
                            Try Again
                        </button>

                    </div>
                )}

                {!loading && !error && hospitals.length === 0 && (
                    <div className="nearby-message">
                        No hospitals available.
                    </div>
                )}

                {!loading && !error && userLocation && hospitals.length > 0 && (

                    <>

                        <div className="map-section">

                            <div className="hospital-map">

                                <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY} >

                                    <div className="map-wrapper">

                                        <Map defaultCenter={userLocation} defaultZoom={12}
                                            mapId="DEMO_MAP_ID" gestureHandling="greedy"
                                            style={{
                                                width: "100%",
                                                height: "100%"
                                            }}
                                        >

                                            <AdvancedMarker position={userLocation} >

                                                <div className="user-marker">
                                                    <div></div>
                                                </div>

                                            </AdvancedMarker>

                                            {hospitals.map((hospital) => {

                                                const coordinates = hospital.hospitalLocation.coordinates;

                                                return (

                                                    <AdvancedMarker key={hospital._id}
                                                        position={{ lat: coordinates[1], lng: coordinates[0] }}
                                                        onClick={() => showHospital(hospital) }
                                                    >

                                                        <div className="hospital-marker">

                                                            <div className="hospital-marker-name">
                                                                {hospital.hospitalName}
                                                            </div>

                                                            <div className="hospital-marker-distance">
                                                                {hospital.distance.toFixed(2)} km
                                                            </div>

                                                            <MapPin size={30} />

                                                        </div>

                                                    </AdvancedMarker>

                                                );

                                            })}

                                            {routeHospital && (

                                                <RouteDisplay userLocation={userLocation} destination={routeHospital}
                                                    setRouteInfo={setRouteInfo} setRouteLoading={setRouteLoading} setRouteError={setRouteError}
                                                />
                                            )}
                                        </Map>

                                        {selectedHospital && (

                                            <div className="map-bottom-panel">

                                                <button className="close-map-panel"
                                                    onClick={() => { setSelectedHospital(null); clearRoute(); }}
                                                >
                                                    <X size={20} />
                                                </button>

                                                <div className="map-panel-hospital">

                                                    <div className="map-panel-icon">
                                                        <Hospital size={23} />
                                                    </div>

                                                    <div>
                                                        <h3>
                                                            {selectedHospital.hospitalName}
                                                        </h3>

                                                        <p>
                                                            {selectedHospital.hospitalAddress}
                                                        </p>
                                                    </div>

                                                </div>

                                                {!routeHospital && (

                                                    <button className="directions-btn" onClick={showRoute} >
                                                        <Navigation size={18} />
                                                        Get Directions
                                                    </button>

                                                )}

                                                {routeLoading && (
                                                    <p className="route-status">
                                                        Calculating driving route...
                                                    </p>
                                                )}

                                                {routeError && (
                                                    <p className="route-error">
                                                        {routeError}
                                                    </p>
                                                )}

                                                {routeInfo && (

                                                    <div className="eta-section">

                                                        <div className="eta-main">

                                                            <h2>
                                                                {routeInfo.duration}
                                                            </h2>

                                                            <p>
                                                                Estimated travel time
                                                            </p>

                                                        </div>

                                                        <div className="eta-details">

                                                            <div>
                                                                <MapPin size={17} />
                                                                <span>
                                                                    {routeInfo.distance} km
                                                                </span>
                                                            </div>

                                                            <div>
                                                                <Clock size={17} />
                                                                <span>
                                                                    Arrival at {routeInfo.arrival}
                                                                </span>
                                                            </div>

                                                        </div>

                                                        <button className="clear-route-btn" onClick={clearRoute} >
                                                            Clear Route
                                                        </button>

                                                    </div>
                                                )}
                                            </div>
                                        )}

                                    </div>

                                </APIProvider>

                            </div>

                        </div>

                        <div className="hospital-list-heading">
                            <h2>Available Hospitals</h2>
                            <p>
                                Hospitals that are nearest from your location.
                            </p>
                        </div>

                        <div className="hospital-grid">

                            {hospitals.map((hospital) => (

                                <div key={hospital._id} className="hospital-card" >

                                    <div className="hospital-card-header">

                                        <div className="hospital-icon">
                                            <Hospital size={25} />
                                        </div>

                                        <div>
                                            <h3>
                                                {hospital.hospitalName}
                                            </h3>

                                            <p>
                                                {hospital.hospitalType}
                                            </p>
                                        </div>

                                    </div>

                                    <p className="hospital-address">
                                        {hospital.hospitalAddress}
                                    </p>

                                    <div className="hospital-distance">
                                        <MapPin size={18} />
                                        {hospital.distance.toFixed(2)} km away
                                    </div>

                                    <button className="view-details-btn" onClick={() => navigate(`/hospital/${hospital._id}`) } >
                                        View Details
                                    </button>

                                </div>

                            ))}

                        </div>

                    </>

                )}

            </div>

        </section>

    );

}

export default NearbyHospitals;
