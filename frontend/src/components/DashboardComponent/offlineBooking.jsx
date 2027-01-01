
import "./offlineBooking.css";
import { useState, useEffect } from "react";
import { handleError, handleSuccess } from "../../toastmsg";
import { ToastContainer } from "react-toastify";

function OfflineBooking() {

    const [bookingType, setBookingType] = useState("");
    const [services, setServices] = useState([]);
    const [selectedService, setSelectedService] = useState("");

    const [beds, setBeds] = useState([]);
    const [medicalResources, setMedicalResources] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [ambulances, setAmbulances] = useState([]);
    const [bloods, setBloods] = useState([]);

    const [patientName, setPatientName] = useState("");
    const [patientPhone, setPatientPhone] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [paidAmount, setPaidAmount] = useState(0);
    const [startDate, setStartDate] = useState("");
    const [appointmentDate, setAppointmentDate] = useState("");
    const [pickupLocation, setPickupLocation] = useState("");
    const [destination, setDestination] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const token = localStorage.getItem("token");

    const getResources = async () => {

        try {

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [ bedResponse, resourceResponse, doctorResponse, ambulanceResponse, bloodResponse ] = await Promise.all([

                fetch(`${import.meta.env.VITE_API_URL}/bed/view`, { headers }),
                fetch(`${import.meta.env.VITE_API_URL}/medicalResource/view`, { headers }),
                fetch(`${import.meta.env.VITE_API_URL}/doctor/view`, { headers }),
                fetch(`${import.meta.env.VITE_API_URL}/ambulance/view`, { headers }),
                fetch(`${import.meta.env.VITE_API_URL}/blood/view`, { headers })

            ]);

            const bedData = await bedResponse.json();
            const resourceData = await resourceResponse.json();
            const doctorData = await doctorResponse.json();
            const ambulanceData = await ambulanceResponse.json();
            const bloodData = await bloodResponse.json();

            if (bedData.success) {
                setBeds(bedData.beds.filter(bed => bed.availableBeds > 0));
            }

            if (resourceData.success) {
                setMedicalResources(
                    resourceData.medicalResource.filter(
                        resource => resource.availableMedicalResource > 0
                    )
                );
            }

            if (doctorData.success) {
                setDoctors(
                    doctorData.doctors.filter(doctor => doctor.available)
                );
            }

            if (ambulanceData.success) {
                setAmbulances(
                    ambulanceData.ambulances.filter(
                        ambulance => ambulance.availabilityStatus === "Available"
                    )
                );
            }

            if (bloodData.success) {
                setBloods(
                    bloodData.bloods.filter(blood => blood.availableBags > 0)
                );
            }

        } catch (error) {

            handleError("Failed to load hospital resources!");

        } finally {

            setLoading(false);

        }

    };

    useEffect(() => {

        getResources();

    }, []);

    useEffect(() => {

        setSelectedService("");
        setQuantity(1);
        setPaidAmount(0);

        if (bookingType === "Bed") {
            setServices(beds);
        } else if (bookingType === "MedicalResource") {
            setServices(medicalResources);
        } else if (bookingType === "Doctor") {
            setServices(doctors);
        } else if (bookingType === "Ambulance") {
            setServices(ambulances);
        } else if (bookingType === "Blood") {
            setServices(bloods);
        } else {
            setServices([]);
        }

    }, [bookingType, beds, medicalResources, doctors, ambulances, bloods]);

    const getServiceName = (service) => {

        if (bookingType === "Bed") {
            return service.bedType;
        }

        if (bookingType === "MedicalResource") {
            return service.medicalResourceName;
        }

        if (bookingType === "Doctor") {
            return service.doctorName;
        }

        if (bookingType === "Ambulance") {
            return service.vehicalNumber;
        }

        if (bookingType === "Blood") {
            return service.bloodGroup;
        }

        return "";

    };

    const submitBooking = async (event) => {

        event.preventDefault();

        if (!selectedService) {
            handleError("Please select a service!");
            return;
        }

        if (!Number.isFinite(Number(paidAmount)) || Number(paidAmount) < 0) {
            handleError("Please enter a valid paid amount!");
            return;
        }

        const bookingData = { bookingType, patientName, patientPhone, quantity: Number(quantity), paidAmount: Number(paidAmount) };

        if (bookingType === "Bed") {

            bookingData.bedId = selectedService;
            bookingData.startDate = startDate;

        } else if (bookingType === "MedicalResource") {

            bookingData.resourceId = selectedService;

        } else if (bookingType === "Doctor") {

            bookingData.doctorId = selectedService;
            bookingData.appointmentDate = appointmentDate;

        } else if (bookingType === "Ambulance") {

            bookingData.ambulanceId = selectedService;
            bookingData.pickupLocation = pickupLocation;
            bookingData.destination = destination;

        } else if (bookingType === "Blood") {

            bookingData.bloodId = selectedService;

        }

        try {

            setSubmitting(true);

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/booking/offline-create`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(bookingData)
                }
            );

            const result = await response.json();

            if (result.success) {

                handleSuccess(result.message || "Offline booking created successfully!");

                setBookingType("");
                setSelectedService("");
                setPatientName("");
                setPatientPhone("");
                setQuantity(1);
                setPaidAmount(0);
                setStartDate("");
                setAppointmentDate("");
                setPickupLocation("");
                setDestination("");

                getResources();

            } else {

                handleError(result.message || "Booking failed!");

            }

        } catch (error) {

            handleError("Something went wrong!");

        } finally {

            setSubmitting(false);

        }

    };

    if (loading) {
        return <p>Loading resources...</p>;
    }

    return (

        <div className="offline-booking-container">

            <div className="offline-booking-header">
                <h2>Create Offline Booking</h2>
            </div>

            <form className="offline-booking-form" onSubmit={submitBooking}>

                <div className="offline-booking-group">

                    <label>Booking Type</label>

                    <select value={bookingType} onChange={(event) => setBookingType(event.target.value)} required >
                        <option value="">Select Booking Type</option>
                        <option value="Bed">Bed</option>
                        <option value="MedicalResource">Medical Resource</option>
                        <option value="Doctor">Doctor</option>
                        <option value="Ambulance">Ambulance</option>
                        <option value="Blood">Blood</option>
                    </select>

                </div>

                {bookingType && (

                    <div className="offline-booking-group">

                        <label>Select {bookingType === "MedicalResource" ? "Medical Resource" : bookingType}</label>

                        <select value={selectedService} onChange={(event) => setSelectedService(event.target.value)} required >

                            <option value="">Select Service</option>

                            {services.map(service => (

                                <option key={service._id} value={service._id}>
                                    {getServiceName(service)}
                                </option>

                            ))}

                        </select>

                        {services.length === 0 && (
                            <p className="offline-booking-note">
                                No available services found.
                            </p>
                        )}

                    </div>

                )}

                {selectedService && (

                    <>

                        <div className="offline-booking-group">

                            <label>Patient Name</label>

                            <input type="text" value={patientName}
                                onChange={(event) => setPatientName(event.target.value)}
                                placeholder="Enter patient name" required
                            />

                        </div>

                        <div className="offline-booking-group">

                            <label>Patient Phone</label>

                            <input type="tel" value={patientPhone}
                                onChange={(event) => setPatientPhone(event.target.value)}
                                placeholder="Enter patient phone" required
                            />

                        </div>

                        {(bookingType === "Bed" ||
                            bookingType === "MedicalResource" ||
                            bookingType === "Blood") && (

                                <div className="offline-booking-group">

                                    <label>Quantity</label>

                                    <input type="number" min="1"
                                        max={
                                            bookingType === "Bed"
                                                ? selectedService && beds.find(bed => bed._id === selectedService)?.availableBeds
                                                : bookingType === "MedicalResource"
                                                    ? selectedService && medicalResources.find(resource => resource._id === selectedService)?.availableMedicalResource
                                                    : selectedService && bloods.find(blood => blood._id === selectedService)?.availableBags
                                        }
                                        value={quantity}
                                        onChange={(event) => setQuantity(event.target.value)} required
                                    />

                                </div>

                            )}

                        <div className="offline-booking-group">

                            <label>Paid Amount (৳)</label>

                            <input type="number" min="0" step="0.01" value={paidAmount}
                                onChange={(event) => setPaidAmount(event.target.value)}
                                placeholder="Enter received amount" required
                            />

                        </div>

                        {bookingType === "Bed" && (

                            <div className="offline-booking-group">

                                <label>Starting Date</label>

                                <input type="date"
                                    min={new Date().toISOString().split("T")[0]} value={startDate}
                                    onChange={(event) => setStartDate(event.target.value)} required
                                />

                            </div>

                        )}

                        {bookingType === "Doctor" && (

                            <div className="offline-booking-group">

                                <label>Appointment Date</label>

                                <input type="datetime-local"
                                    min={new Date().toISOString().slice(0, 16)} value={appointmentDate}
                                    onChange={(event) => setAppointmentDate(event.target.value)} required
                                />

                            </div>

                        )}

                        {bookingType === "Ambulance" && (

                            <>

                                <div className="offline-booking-group">

                                    <label>Pickup Location</label>

                                    <input type="text" value={pickupLocation}
                                        onChange={(event) => setPickupLocation(event.target.value)}
                                        placeholder="Enter pickup location" required
                                    />

                                </div>

                                <div className="offline-booking-group">

                                    <label>Destination</label>

                                    <input type="text" value={destination}
                                        onChange={(event) => setDestination(event.target.value)}
                                        placeholder="Enter destination" required
                                    />

                                </div>

                            </>

                        )}

                        <button type="submit" className="offline-booking-submit" disabled={submitting} >
                            {submitting ? "Creating Booking..." : "Create Offline Booking"}
                        </button>

                    </>

                )}

            </form>

            <ToastContainer />

        </div>

    );

}

export default OfflineBooking;
