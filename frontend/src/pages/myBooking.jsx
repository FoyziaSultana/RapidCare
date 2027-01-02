
import { useState, useEffect } from "react";
import { CalendarDays, Hospital, Phone, BedDouble, Stethoscope, Activity, Droplets, Ambulance, XCircle, CreditCard } from "lucide-react";

import "./myBooking.css";

function MyBookings() {

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState("present");

    const presentBookings = bookings.filter(
        booking => ["Pending", "Accepted"].includes(booking.bookingStatus)
    );

    const pastBookings = bookings.filter(
        booking => ["Completed", "Cancelled", "Rejected"].includes(booking.bookingStatus)
    );

    const displayedBookings = activeTab === "present"
        ? presentBookings
        : pastBookings;

    useEffect(() => {
        getMyBookings();
    }, []);

    const getMyBookings = async () => {

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/booking/my-bookings`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (data.success) {
                setBookings(data.bookings);
            } else {
                setError(data.message || "Unable to load bookings.");
            }

        } catch (error) {
            setError("Something went wrong.");
        } finally {
            setLoading(false);
        }

    };

    const cancelBooking = async (bookingId) => {

        const confirmCancel = window.confirm("Are you sure you want to cancel this booking?");

        if (!confirmCancel) {
            return;
        }

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/booking/cancel-my-booking/${bookingId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        bookingStatus: "Cancelled"
                    })
                }
            );

            const data = await response.json();

            if (data.success) {
                getMyBookings();
            } else {
                setError(data.message || "Unable to cancel booking.");
            }

        } catch (error) {
            setError("Something went wrong.");
        }

    };

    const initiatePayment = async (bookingId) => {

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/booking/initiate-payment`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        bookingId
                    })
                }
            );

            const data = await response.json();

            if (data.success && data.checkoutUrl) {
                window.location.href = data.checkoutUrl;
            } else {
                setError(data.message || "Unable to initiate payment.");
            }

        } catch (error) {
            setError("Something went wrong.");
        }

    };

    const getServiceName = (booking) => {

        if (booking.bookingType === "Bed") {
            return booking.bedId?.bedType || "Bed";
        }

        if (booking.bookingType === "MedicalResource") {
            return booking.resourceId?.medicalResourceName || "Medical Resource";
        }

        if (booking.bookingType === "Doctor") {
            return booking.doctorId?.doctorName || "Doctor";
        }

        if (booking.bookingType === "Ambulance") {
            return booking.ambulanceId?.vehicalNumber || "Ambulance";
        }

        if (booking.bookingType === "Blood") {
            return booking.bloodId?.bloodGroup || "Blood";
        }

        return booking.bookingType;

    };

    const getServiceIcon = (type) => {

        if (type === "Bed") return <BedDouble size={24} />;
        if (type === "MedicalResource") return <Activity size={24} />;
        if (type === "Doctor") return <Stethoscope size={24} />;
        if (type === "Ambulance") return <Ambulance size={24} />;
        if (type === "Blood") return <Droplets size={24} />;

    };

    if (loading) {
        return <p>Loading bookings...</p>;
    }

    return (
        <section className="my-bookings">

            <div className="my-bookings-container">

                <div className="my-bookings-heading">
                    <h2>My Bookings</h2>
                    <p>View and manage your hospital bookings</p>
                </div>

                {error && (
                    <p className="booking-page-error">{error}</p>
                )}

                <div className="booking-tabs">

                    <button
                        className={activeTab === "present" ? "active" : ""}
                        onClick={() => setActiveTab("present")}
                    >
                        Present Bookings ({presentBookings.length})
                    </button>

                    <button
                        className={activeTab === "past" ? "active" : ""}
                        onClick={() => setActiveTab("past")}
                    >
                        Past Booking History ({pastBookings.length})
                    </button>

                </div>

                {displayedBookings.length === 0 ? (

                    <div className="no-bookings">
                        <CalendarDays size={45} />
                        <h3>No Bookings Found</h3>
                        <p>
                            {activeTab === "present"
                                ? "You don't have any present bookings."
                                : "You don't have any past booking history."}
                        </p>
                    </div>

                ) : (

                    <div className="my-bookings-list">

                        {displayedBookings.map((booking) => (

                            <div className="my-booking-card" key={booking._id}>

                                <div className="my-booking-header">

                                    <div className="my-booking-service">
                                        {getServiceIcon(booking.bookingType)}
                                        <div>
                                            <h3>{getServiceName(booking)}</h3>
                                            <p>{booking.bookingType}</p>
                                        </div>
                                    </div>

                                    <span className={`booking-status ${booking.bookingStatus.toLowerCase()}`}>
                                        {booking.bookingStatus}
                                    </span>

                                </div>

                                <div className="my-booking-details">

                                    <p>
                                        <Hospital size={17} />
                                        {booking.hospitalId?.hospitalName || "Hospital"}
                                    </p>

                                    <p>
                                        <Phone size={17} />
                                        {booking.patientPhone}
                                    </p>

                                    <p>
                                        <CalendarDays size={17} />
                                        {new Date(booking.createdAt).toLocaleDateString()}
                                    </p>

                                </div>

                                {booking.bookingType === "Bed" && booking.startDate && (
                                    <p className="booking-extra-info">
                                        Starting Date: {new Date(booking.startDate).toLocaleDateString()}
                                    </p>
                                )}

                                {booking.bookingType === "Doctor" && booking.appointmentDate && (
                                    <p className="booking-extra-info">
                                        Appointment: {new Date(booking.appointmentDate).toLocaleString()}
                                    </p>
                                )}

                                {booking.bookingType === "Ambulance" && (
                                    <div className="booking-extra-info">
                                        <p>Pickup: {booking.pickupLocation}</p>
                                        <p>Destination: {booking.destination}</p>
                                        <p>Distance: {booking.distanceKm} KM</p>
                                    </div>
                                )}

                                <div className="my-booking-footer">

                                    <h3>
                                        Total: ৳{booking.totalAmount}
                                    </h3>

                                    {booking.paymentStatus && (
                                        <span className={`payment-status ${booking.paymentStatus.toLowerCase()}`}>
                                            Payment: {booking.paymentStatus}
                                        </span>
                                    )}

                                </div>

                                {booking.paymentStatus !== "Paid" &&
                                    booking.bookingStatus === "Accepted" && (
                                        <button className="pay-booking-button" onClick={() => initiatePayment(booking._id)}>
                                            <CreditCard size={17} />
                                            Pay Now
                                        </button>
                                    )}

                                {booking.bookingStatus === "Pending" &&
                                    booking.paymentStatus === "Pending" && (
                                        <p className="booking-extra-info">
                                            Your booking is waiting for hospital approval.
                                            You can make the payment after the hospital accepts your booking.
                                        </p>
                                    )}

                                {booking.bookingType === "Ambulance" &&
                                    booking.bookingStatus === "Pending" &&
                                    booking.paymentStatus === "Pending" && (
                                        <p className="booking-extra-info">
                                            Payment will be available after hospital acceptance.
                                        </p>
                                    )}

                                {booking.bookingStatus === "Pending" && (
                                    <button className="cancel-booking-button" onClick={() => cancelBooking(booking._id)}>
                                        <XCircle size={17} />
                                        Cancel Booking
                                    </button>
                                )}

                            </div>

                        ))}

                    </div>

                )}

            </div>

        </section>
    );
}

export default MyBookings;
