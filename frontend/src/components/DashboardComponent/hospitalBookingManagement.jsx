
import { useState, useEffect } from "react";
import { toast, ToastContainer } from "react-toastify";
import { RefreshCw } from "lucide-react";

import "./hospitalBookingManagement.css";

const API_URL = import.meta.env.VITE_API_URL;

function HospitalBookingManagement() {

    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("All");
    const [paymentAmounts, setPaymentAmounts] = useState({});
    const [paymentLoading, setPaymentLoading] = useState("");

    const token = localStorage.getItem("token");

    const fetchBookings = async () => {

        try {

            setLoading(true);

            const response = await fetch(`${API_URL}/booking/hospital-bookings`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to load bookings");
            }

            setBookings(result.bookings || []);

        } catch (error) {

            toast.error(error.message);

        } finally {

            setLoading(false);

        }
    };

    useEffect(() => {
        fetchBookings();
    }, []);

    const updateStatus = async (bookingId, status) => {

        try {

            const response = await fetch(`${API_URL}/booking/update-status/${bookingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ bookingStatus: status })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to update booking");
            }

            toast.success(`Booking ${status} successfully`);

            fetchBookings();

        } catch (error) {

            toast.error(error.message);

        }
    };

    const collectPayment = async (bookingId) => {

        try {

            const amountReceived = Number(paymentAmounts[bookingId]);

            if (!Number.isFinite(amountReceived) || amountReceived <= 0) {
                toast.error("Enter a valid payment amount");
                return;
            }

            setPaymentLoading(bookingId);

            const response = await fetch(`${API_URL}/booking/collect-payment/${bookingId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ amountReceived })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Failed to collect payment");
            }

            toast.success("Payment collected successfully");

            setPaymentAmounts((prev) => ({
                ...prev,
                [bookingId]: ""
            }));

            await fetchBookings();

        } catch (error) {

            toast.error(error.message);

        } finally {

            setPaymentLoading("");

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

    const filteredBookings = bookings.filter((booking) => {

        if (filter === "All") {
            return true;
        }

        return booking.bookingSource === filter;

    });

    return (

        <div className="hospital-booking-container">

            <ToastContainer position="top-right" />

            <div className="hospital-booking-header">

                <div>
                    <h2>Hospital Bookings</h2>
                    <p>Manage your hospital's online and offline bookings.</p>
                </div>

                <button className="booking-refresh-btn" onClick={fetchBookings}>
                    <RefreshCw size={17} />
                    Refresh
                </button>

            </div>

            <div className="booking-filter-buttons">

                {["All", "Online", "Offline"].map((item) => (

                    <button key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>
                        {item}
                    </button>

                ))}

            </div>

            {loading ? (

                <div className="booking-loading">
                    Loading bookings...
                </div>

            ) : filteredBookings.length === 0 ? (

                <div className="booking-empty">
                    No bookings found.
                </div>

            ) : (

                <div className="hospital-booking-list">

                    {filteredBookings.map((booking) => {

                        const totalAmount = Number(booking.totalAmount || 0);
                        const paidAmount = Number(booking.paidAmount || 0);
                        const dueAmount = Math.max(0, totalAmount - paidAmount);

                        const isEstimated =
                            booking.bookingStatus !== "Completed" &&
                            ["Bed", "MedicalResource"].includes(booking.bookingType);

                        const canCollectPayment = booking.bookingSource === "Offline" && booking.bookingStatus === "Completed" && dueAmount > 0;

                        return (

                            <div className="hospital-booking-card" key={booking._id}>

                                <div className="booking-card-top">

                                    <div>
                                        <h3>{getServiceName(booking)}</h3>
                                        <span className="booking-type">
                                            {booking.bookingType}
                                        </span>
                                    </div>

                                    <span className={`booking-status ${booking.bookingStatus?.toLowerCase()}`}>
                                        {booking.bookingStatus}
                                    </span>

                                </div>

                                <div className="booking-information">

                                    <p>
                                        <strong>Patient:</strong> {booking.patientName}
                                    </p>

                                    <p>
                                        <strong>Phone:</strong> {booking.patientPhone}
                                    </p>

                                    <p>
                                        <strong>Source:</strong> {booking.bookingSource}
                                    </p>

                                    <p>
                                        <strong>Quantity:</strong> {booking.quantity}
                                    </p>

                                    <p>
                                        <strong>Payment Status:</strong> {booking.paymentStatus || "Pending"}
                                    </p>

                                    <p>
                                        <strong>{isEstimated ? "Estimated Total Amount:" : "Total Amount:"}</strong>{" "}
                                        ৳{totalAmount.toFixed(2)}
                                    </p>

                                    <p>
                                        <strong>Paid Amount:</strong>{" "}
                                        ৳{paidAmount.toFixed(2)}
                                    </p>

                                    <p>
                                        <strong>{isEstimated ? "Estimated Due Amount:" : "Due Amount:"}</strong>{" "}
                                        ৳{dueAmount.toFixed(2)}
                                    </p>

                                    <p>
                                        <strong>Booking Date:</strong>{" "}
                                        {new Date(booking.createdAt).toLocaleString()}
                                    </p>

                                    {booking.startDate && (
                                        <p>
                                            <strong>Start Date:</strong>{" "}
                                            {new Date(booking.startDate).toLocaleDateString()}
                                        </p>
                                    )}

                                    {booking.appointmentDate && (
                                        <p>
                                            <strong>Appointment:</strong>{" "}
                                            {new Date(booking.appointmentDate).toLocaleString()}
                                        </p>
                                    )}

                                    {booking.pickupLocation && (
                                        <p>
                                            <strong>Pickup:</strong> {booking.pickupLocation}
                                        </p>
                                    )}

                                    {booking.destination && (
                                        <p>
                                            <strong>Destination:</strong> {booking.destination}
                                        </p>
                                    )}

                                </div>

                                {canCollectPayment && (

                                    <div className="booking-payment-section">

                                        <h4>Collect Due Payment</h4>

                                        <input type="number" min="0.01" max={dueAmount} step="0.01"
                                            placeholder="Enter received amount"
                                            value={paymentAmounts[booking._id] ?? ""}
                                            onChange={(event) => setPaymentAmounts((prev) => ({
                                                ...prev,
                                                [booking._id]: event.target.value
                                            }))}
                                        />

                                        <button className="booking-complete-btn"
                                            onClick={() => collectPayment(booking._id)}
                                            disabled={paymentLoading === booking._id}
                                        >
                                            {paymentLoading === booking._id ? "Processing..." : "Collect Payment"}
                                        </button>

                                    </div>

                                )}

                                <div className="booking-card-actions">

                                    {booking.bookingStatus === "Pending" && (
                                        <>
                                            <button className="booking-accept-btn" onClick={() => updateStatus(booking._id, "Accepted")}>
                                                Accept
                                            </button>

                                            <button className="booking-reject-btn" onClick={() => updateStatus(booking._id, "Rejected")}>
                                                Reject
                                            </button>
                                        </>
                                    )}

                                    {booking.bookingStatus === "Accepted" && (
                                        <button className="booking-complete-btn" onClick={() => updateStatus(booking._id, "Completed")}>
                                            Complete
                                        </button>
                                    )}

                                </div>

                            </div>

                        );

                    })}

                </div>

            )}

        </div>

    );

}

export default HospitalBookingManagement;
