import { useSearchParams, useNavigate } from "react-router-dom";
import { CheckCircle, XCircle } from "lucide-react";
import "./paymentResult.css";

function PaymentResult() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const status = searchParams.get("status");
    const bookingId = searchParams.get("bookingId");

    const isSuccess = status === "success";

    return (
        <div className="payment-result-container">
            <div className="payment-result-card">
                {isSuccess ? (
                    <CheckCircle className="payment-success-icon" />
                ) : (
                    <XCircle className="payment-failed-icon" />
                )}

                <h2>
                    {isSuccess ? "Payment Successful!" : "Payment Failed!"}
                </h2>

                <p>
                    {isSuccess
                        ? "Your payment has been completed successfully."
                        : "Your payment could not be completed. Please try again."}
                </p>

                {isSuccess && bookingId && (
                    <p className="payment-booking-id">
                        Booking ID: {bookingId}
                    </p>
                )}

                <button onClick={() => navigate("/my-bookings")}>
                    Go to My Bookings
                </button>
            </div>
        </div>
    );
}

export default PaymentResult;