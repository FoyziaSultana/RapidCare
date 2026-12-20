
import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Hospital, MapPin, Phone, BedDouble, Activity, Droplets, Ambulance, Stethoscope } from "lucide-react";

import "./hospitalDetails_UI.css";

function HospitalDetails() {

    const { hospitalId } = useParams();
    const [hospital, setHospital] = useState(null);
    const [beds, setBeds] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [activeTab, setActiveTab] = useState( localStorage.getItem("activeHospitalTab") || "Overview");
    const [loading, setLoading] = useState(true);
    const [loadingBeds, setLoadingBeds] = useState(true);
    const [loadingDoctors, setLoadingDoctors] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [medicalResources, setMedicalResources] = useState([]);
    const [loadingResources, setLoadingResources] = useState(true);
    const [resourceLastUpdated, setResourceLastUpdated] = useState(null);
    const [bloods, setBloods] = useState([]);
    const [loadingBlood, setLoadingBlood] = useState(true);
    const [bloodLastUpdated, setBloodLastUpdated] = useState(null);
    const [ambulances, setAmbulances] = useState([]);
    const [loadingAmbulances, setLoadingAmbulances] = useState(true);
    const [ambulanceLastUpdated, setAmbulanceLastUpdated] = useState(null);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 60000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        getHospitalDetails();
        getBeds();
        getDoctors();
        getMedicalResources();
        getBloods();
        getAmbulances();
    }, [hospitalId]);

    useEffect(() => { localStorage.setItem("activeHospitalTab", activeTab); }, [activeTab]);


    const getHospitalDetails = async () => {
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/hospital/approved/${hospitalId}`
            );
            const data = await response.json();

            if (data.success) {
                setHospital(data.hospital);
            }
        } catch (error) {
        } finally {
            setLoading(false);
        }

    };

    const getBeds = async () => {
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/bed/view/${hospitalId}`
            );
            const data = await response.json();

            if (data.success) {
                setBeds(data.beds);
            }
        } catch (error) {
        } finally {
            setLoadingBeds(false);
        }
    };



    const getDoctors = async () => {
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/doctor/view/${hospitalId}`
            );
            const data = await response.json();
            if (data.success) {
                setDoctors(data.doctors);
                setLastUpdated(data.lastUpdated);
            }
        } catch (error) {
        } finally {
            setLoadingDoctors(false);
        }
    };



    const getMedicalResources = async () => {

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/medicalResource/view/${hospitalId}`);
            const data = await response.json();

            if (data.success) {
                setMedicalResources(data.medicalResource);
                setResourceLastUpdated(data.lastUpdated);
            }
        } catch (error) {
        } finally {
            setLoadingResources(false);
        }
    };

    const getBloods = async () => {

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/blood/view/${hospitalId}`);

            const data = await response.json();

            if (data.success) {
                setBloods(data.bloods);
                setBloodLastUpdated(data.lastUpdated);
            }

        } catch (error) {
        } finally {
            setLoadingBlood(false);
        }

    };

    const getAmbulances = async () => {

    try {

        const response = await fetch( `${import.meta.env.VITE_API_URL}/ambulance/view/${hospitalId}`);

        const data = await response.json();

        if (data.success) {
            setAmbulances(data.ambulances);
            setAmbulanceLastUpdated(data.lastUpdated);
        }

    } catch (error) {
    } finally {
        setLoadingAmbulances(false);
    }

};

    if (loading) {
        return <p>Loading hospital information...</p>;
    }

    if (!hospital) {
        return <p>Hospital information not found</p>;
    }

    const tabs = [
        { name: "Overview", icon: Hospital },
        { name: "Beds", icon: BedDouble },
        { name: "Emergency Unit", icon: Stethoscope },
        { name: "Resources", icon: Activity },
        { name: "Blood", icon: Droplets },
        { name: "Ambulance", icon: Ambulance }
    ];

    const showBeds = () => {

        if (loadingBeds) {
            return <p>Loading beds...</p>;
        }
        if (beds.length === 0) {
            return <p className="empty-message">No bed information available.</p>;
        }

        return (
            <div className="bed-list">
                {beds.map((bed) => (
                    <div className="bed-card" key={bed._id}>
                        <h3>{bed.bedType}</h3>
                        <p className="bed-available">
                            {bed.availableBeds}
                        </p>

                        <p>Available Beds</p>

                        <div className="bed-total">
                            Total Beds: {bed.totalBeds}
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    const showDoctors = () => {
        if (loadingDoctors) {
            return <p>Loading doctors...</p>;
        }

        if (doctors.length === 0) {
            return <p className="empty-message">No doctors available.</p>;
        }

        return (
            <div className="doctor-list">
                {doctors.map((doctor) => (

                    <div className="doctor-card" key={doctor._id}>

                        <div className="doctor-icon">
                            <Stethoscope size={28} />
                        </div>

                        <h3>{doctor.doctorName}</h3>

                        <p>{doctor.specialization}</p>

                        <p>Experience: {doctor.experiance} Years</p>

                        <span className={doctor.available ? "doctor-available" : "doctor-unavailable"}>
                            {doctor.available ? "Available" : "Unavailable"}
                        </span>

                    </div>
                ))}
            </div>

        );
    };

    const showResources = () => {
        if (loadingResources) return <p>Loading resources...</p>;

        if (medicalResources.length === 0) {
            return <p className="empty-message">No medical resources available.</p>;
        }
        return (

            <div className="resource-list">
                {medicalResources.map((resource) => (

                    <div className="resource-card" key={resource._id}>
                        <div className="resource-icon">
                            <Activity size={28} />
                        </div>

                        <h3>{resource.medicalResourceName}</h3>

                        <p className="resource-available">
                            {resource.availableMedicalResource}
                        </p>
                        <p>Available</p>
                        <div className="resource-info">
                            <span>Total: {resource.totalMedicalResource}</span>
                            <span>Occupied: {resource.occupiedMedicalResource}</span>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    const showBlood = () => {

        if (loadingBlood) { return <p>Loading blood information...</p>; }

        if (bloods.length === 0) { return <p className="empty-message">No blood information available.</p>; }

        return (
            <div className="blood-list">

                {bloods.map((blood) => (

                    <div className="blood-card" key={blood._id}>

                        <div className="blood-icon">
                            <Droplets size={28} />
                        </div>

                        <h3>{blood.bloodGroup}</h3>

                        <p className="blood-available">
                            {blood.availableBags}
                        </p>

                        <p>Available Bags</p>

                        <div className="blood-info">
                            Total Bags: {blood.totalBags}
                        </div>

                    </div>
                ))}
            </div>
        );
    };

    const showAmbulances = () => {

    if (loadingAmbulances) {
        return <p>Loading ambulances...</p>;
    }

    if (ambulances.length === 0) {
        return <p className="empty-message">No ambulance information available.</p>;
    }

    return (
        <div className="ambulance-list">

            {ambulances.map((ambulance) => (

                <div className="ambulance-card" key={ambulance._id}>

                    <div className="ambulance-icon">
                        <Ambulance size={28} />
                    </div>

                    <h3>{ambulance.vehicalNumber}</h3>

                    <div className="ambulance-info">

                        <p>
                            Driver: {ambulance.ambulanceDriverName}
                        </p>

                        <p>
                            Phone: {ambulance.ambulanceDriverPhone}
                        </p>

                    </div>

                </div>
            ))}

        </div>
    );
};

    const showContent = () => {

        if (activeTab === "Overview") {
            return (
                <>
                    <div className="content-heading">
                        <h2>Hospital Overview</h2>
                        <p>Hospital information and available facilities</p>
                    </div>

                    <div className="overview-section">
                        <h3>Available Beds</h3>
                        {showBeds()}
                        <h3>Emergecy Unit</h3>
                        {showDoctors()}
                        <h3>Available Resources</h3>
                        {showResources()}
                        <h3>Available Bloods</h3>
                        {showBlood()}
                        <h3>Available Ambulances</h3>
                        {showAmbulances()}
                    </div>
                </>
            );
        }

        if (activeTab === "Beds") {

            return (
                <>
                    <div className="content-heading">
                        <h2>Available Beds</h2>
                        <p>Check available beds in this hospital</p>
                    </div>
                    {showBeds()}
                </>
            );
        }

        if (activeTab === "Emergency Unit") {

            return (
                <>
                    <div className="doctor-heading">
                        <div>
                            <h2>Emergency Unit</h2>
                            <p>Doctors working in this hospital</p>
                        </div>

                        {lastUpdated && (
                            <p>
                                Updated {
                                    formatDistanceToNow(new Date(lastUpdated), {
                                        addSuffix: true,
                                        includeSeconds: false
                                    })
                                }
                            </p>
                        )}
                    </div>

                    {showDoctors()}
                </>
            );
        }

        if (activeTab === "Resources") {
            return (
                <>
                    <div className="doctor-heading">
                        <div>
                            <h2>Medical Resources</h2>
                            <p>Available oxygen and ventilator information</p>
                        </div>

                        {lastUpdated && (
                            <p>
                                Updated {
                                    formatDistanceToNow(new Date(resourceLastUpdated), {
                                        addSuffix: true,
                                        includeSeconds: false
                                    })
                                }
                            </p>
                        )}
                    </div>
                    {showResources()}
                </>
            );
        }

        if (activeTab === "Blood") {
            return (
                <>
                    <div className="doctor-heading">

                        <div>
                            <h2>Blood Availability</h2>
                            <p>Available blood groups and blood bags</p>
                        </div>

                        {bloodLastUpdated && (

                            <p>
                                Updated {
                                    formatDistanceToNow(new Date(bloodLastUpdated), {
                                        addSuffix: true,
                                        includeSeconds: false
                                    })
                                }
                            </p>

                        )}

                    </div>

                    {showBlood()}

                </>
            );
        }

    
        if (activeTab === "Ambulance") {

    return (
        <>
            <div className="doctor-heading">

                <div>
                    <h2>Ambulance Information</h2>
                    <p>Hospital ambulance and driver information</p>
                </div>

                {ambulanceLastUpdated && (

                    <p>
                        Updated {
                            formatDistanceToNow(new Date(ambulanceLastUpdated), {
                                addSuffix: true,
                                includeSeconds: false
                            })
                        }
                    </p>
                )}

            </div>
            {showAmbulances()}
        </>
    );
}
    };



    return (
        <section className="hospital-details">
            <div className="hospital-details-container">

                <div className="hospital-info-card">

                    <div className="hospital-details-header">

                        <div className="details-logo">
                            <Hospital size={32} />
                        </div>

                        <div className="details-title">
                            <h2>{hospital.hospitalName}</h2>
                            <p>{hospital.hospitalType}</p>
                        </div>

                    </div>

                    <div className="hospital-contact-info">
                        <p>
                            <MapPin size={19} />
                            {hospital.hospitalAddress}
                        </p>

                        <p>
                            <Phone size={19} />
                            {hospital.hospitalPhone}
                        </p>

                    </div>

                </div>

                <div className="hospital-content-card">
                    <div className="hospital-tabs">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button

                                    key={tab.name}

                                    className={

                                        activeTab === tab.name

                                            ? "hospital-tab active-tab"

                                            : "hospital-tab"

                                    }

                                    onClick={() => setActiveTab(tab.name)}
                                >
                                    <Icon size={18} />
                                    {tab.name}
                                </button>

                            );

                        })}
                    </div>

                    <div className="tab-content">
                        {showContent()}
                    </div>

                </div>
            </div>

        </section>

    );
}
export default HospitalDetails;