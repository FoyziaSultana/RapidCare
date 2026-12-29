
import { Search, ArrowRight, LocateFixed, Siren } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";

function Hero() {

    const navigate = useNavigate();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [loading, setLoading] = useState(false);
    const [coordinates, setCoordinates] = useState(null);
    const [locationRequested, setLocationRequested] = useState(false);
    const [locationReady, setLocationReady] = useState(false);

    useEffect(() => {

        if (!query.trim() || query.trim().length < 2) {
            setResults([]);
            setShowSuggestions(false);
            setLoading(false);
            return;
        }

        if (!locationRequested) {

            setLocationRequested(true);

            if (navigator.geolocation) {

                navigator.geolocation.getCurrentPosition(
                    (position) => {

                        setCoordinates({
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude
                        });

                        setLocationReady(true);

                    },
                    (error) => {
                        setLocationReady(true);
                    }
                );

            } else {
                setLocationReady(true);
            }

            return;
        }

        if (!locationReady) {
            return;
        }

        const timer = setTimeout(async () => {

            setLoading(true);

            try {

                let url = `${import.meta.env.VITE_API_URL}/search/common?query=${encodeURIComponent(query.trim())}`;
                if (coordinates) {
                    url += `&latitude=${coordinates.latitude}&longitude=${coordinates.longitude}`;
                }
    
                const response = await fetch(url);
                const data = await response.json();

                if (data.success) {
                    setResults(data.results);
                    setShowSuggestions(true);
                } else {
                    setResults([]);
                }

            } catch (error) {

                setResults([]);

            } finally {

                setLoading(false);

            }

        }, 300);

        return () => clearTimeout(timer);

    }, [query, locationRequested, locationReady, coordinates]);


    const handleSuggestion = (item) => {

        setQuery(item.name);
        setShowSuggestions(false);

    };


    const handleSearch = () => {

        if (!query.trim()) {
            return;
        }

        setShowSuggestions(false);

        navigate("/common-search", {
            state: {
                query: query.trim(),
                latitude: coordinates?.latitude ?? null,
                longitude: coordinates?.longitude ?? null
            }
        });

    };

    return (

        <section className="bg-gradient-to-br from-slate-50 via-white to-teal-50/40" id="hero">

            <div className="max-w-7xl mx-auto px-6">

                <div className="min-h-[620px] py-10 lg:py-12 grid lg:grid-cols-2 gap-14 items-center">

                    <div>

                        <div className="flex items-center gap-2 mb-5">

                            <span className="w-2.5 h-2.5 bg-teal-500 rounded-full"></span>

                            <span className="text-[14px] tracking-[0.12em] font-semibold text-teal-600">
                                Healthcare availability, simplified
                            </span>

                        </div>


                        <h1 className="text-5xl lg:text-[54px] leading-[1.08] font-bold tracking-tight text-slate-900 max-w-xl">

                            Find care when{" "}

                            <span className="text-teal-600">
                                every second matters.
                            </span>

                        </h1>


                        <p className="mt-6 text-[20px] leading-7 text-slate-500 max-w-xl">
                            Search nearby hospitals, check live bed and medical resource
                            availability, find doctors, and send a booking request from
                            one place.
                        </p>


                        <div className="mt-7 relative max-w-[515px]">

                            <div className="flex items-center h-[56px] bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">

                                <div className="flex items-center gap-3 flex-1 px-4">

                                    <Search
                                        size={25}
                                        className="text-slate-400 shrink-0"
                                    />

                                    <input type="text" placeholder="Search hospital, specialty or resource"
                                        value={query}
                                        onChange={(e) => {
                                            setQuery(e.target.value);
                                            setShowSuggestions(true);
                                        }}
                                        onFocus={() => setShowSuggestions(true)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                handleSearch();
                                            }
                                        }}
                                        className="w-full outline-none text-base text-slate-700 placeholder:text-slate-400"
                                    />

                                </div>


                                <button onClick={handleSearch} className="h-[40px] mr-2 px-5 flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-lg font-semibold rounded-lg transition-colors" >
                                    Search
                                    <ArrowRight size={20} />
                                </button>

                            </div>


                            {showSuggestions && query.trim().length >= 2 && (

                                <div className="absolute top-full left-0 right-0 z-50 bg-white border border-slate-200 rounded-xl shadow-lg mt-2 max-h-72 overflow-y-auto">

                                    {results.length > 0 ? (

                                        results.slice(0, 5).map((item, index) => (

                                            <div key={index} onMouseDown={() => handleSuggestion(item)}
                                                className="p-3 cursor-pointer hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                                            >

                                                <p className="font-semibold text-slate-800">
                                                    {item.name}
                                                </p>

                                                <p className="text-sm text-slate-500">
                                                    {item.category} | {item.hospital.hospitalName}
                                                </p>

                                            </div>

                                        ))

                                    ) : (

                                        !loading && (

                                            <p className="p-3 text-sm text-slate-500">
                                                No suggestions found
                                            </p>

                                        )

                                    )}

                                </div>

                            )}

                        </div>


                        <div className="mt-4 flex items-center gap-3 flex-wrap">

                            <button
                                onClick={() => navigate("/nearby-hospitals")}
                                className="h-[42px] px-4 flex items-center gap-2 border border-slate-300 bg-white rounded-lg text-base font-semibold text-slate-700 hover:border-teal-400 hover:text-teal-600 transition-colors"
                            >
                                <LocateFixed size={20} />
                                Find hospitals near me
                            </button>


                            <button className="h-[42px] px-3 flex items-center gap-2 text-base font-semibold text-teal-600 hover:text-teal-700 transition-colors">
                                <Siren size={20} />
                                Emergency care
                            </button>

                        </div>

                    </div>


                    <div className="flex justify-end">

                        <div className="w-full max-w-[450px]">

                            <img src="/rapidCareImage.jfif" alt="RapidCare Hospital Finder"
                                className="w-full h-auto object-cover rounded-[40px] shadow-xl"
                            />

                        </div>

                    </div>

                </div>

            </div>

        </section>

    );

}

export default Hero;
