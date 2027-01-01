
require("dotenv").config();
const BookingModel = require("../models/bookingModel");
const UserModel = require("../models/userSchema");
const sendEmail = require("../emailService/emailService");
const generateReceipt = require("../emailService/generateReciept");

const MONEYBAG_URL = "https://sandbox.api.moneybag.com.bd";
const FRONTEND_URL = process.env.FRONTEND_URL || "https://rapid-care-6lln.vercel.app";
const BACKEND_URL = process.env.BACKEND_URL || "https://rapid-care-phi.vercel.app";

const sendBookingReceipt = async (booking) => {
    if (booking.receiptEmailSent) {
        return;
    }

    const updatedBooking = await BookingModel.findOneAndUpdate(
        {
            _id: booking._id,
            receiptEmailSent: false
        },
        {
            $set: { receiptEmailSent: true }
        },
        { new: true }
    );

    if (!updatedBooking) {
        return;
    }

    try {
        const user = await UserModel.findById(booking.userId);

        if (!user) {
            throw new Error("User not found");
        }

        const receiptBuffer = await generateReceipt(
            booking,
            user,
            booking.moneybagTransactionId
        );

        await sendEmail({
            from: `"RapidCare" <${process.env.EMAIL_USER}>`,
            to: user.UserEmail,
            subject: "RapidCare Payment Receipt",
            text: "Your payment was successful. Your receipt is attached.",
            attachments: [
                {
                    filename: `RapidCare-Receipt-${booking._id}.pdf`,
                    content: receiptBuffer,
                    contentType: "application/pdf"
                }
            ]
        });
    } catch (error) {
        await BookingModel.findByIdAndUpdate(booking._id, {
            $set: { receiptEmailSent: false }
        });
    }
};

const initiatePayment = async (req, res) => {
    try {
        const { bookingId } = req.body;

        const booking = await BookingModel.findOne({
            _id: bookingId,
            userId: req.user._id
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (booking.paymentStatus === "Paid") {
            return res.status(400).json({
                success: false,
                message: "Payment already completed"
            });
        }

        if (booking.bookingType === "Ambulance" && booking.bookingStatus !== "Accepted") {
            return res.status(400).json({
                success: false,
                message: "Ambulance booking must be accepted before payment"
            });
        }

        if (booking.totalAmount < 10 || booking.totalAmount > 1000000) {
            return res.status(400).json({
                success: false,
                message: "Payment amount must be between 10 and 1000000 BDT"
            });
        }

        const user = await UserModel.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!process.env.MONEYBAG_API_KEY) {
            return res.status(500).json({
                success: false,
                message: "Moneybag API key is missing"
            });
        }

        const orderId = `RC${Date.now()}${booking._id.toString().slice(-6)}`;

        booking.moneybagOrderId = orderId;
        booking.moneybagSessionId = undefined;
        booking.moneybagTransactionId = undefined;
        await booking.save();

        const callbackUrl = `${BACKEND_URL}/booking/payment-response?order_id=${orderId}`;

        const paymentData = {
            order_id: orderId,
            order_amount: Number(booking.totalAmount).toFixed(2),
            currency: "BDT",
            order_description: `RapidCare ${booking.bookingType} Booking`,
            checkout_source: "WEBSITE_CHECKOUT",
            success_url: callbackUrl,
            cancel_url: callbackUrl,
            fail_url: callbackUrl,
            customer: {
                name: user.UserName,
                email: user.UserEmail,
                phone: user.UserPhone,
                address: "Bangladesh",
                city: "Sylhet",
                country: "Bangladesh"
            }
        };

        const response = await fetch(`${MONEYBAG_URL}/api/v2/payments/checkout`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Merchant-API-Key": process.env.MONEYBAG_API_KEY
            },
            body: JSON.stringify(paymentData)
        });

        const responseData = await response.json();

        if (!response.ok || !responseData.success || !responseData.data?.checkout_url) {
            return res.status(400).json({
                success: false,
                message: responseData.message || "Payment initiation failed",
                details: responseData.detail || responseData.data || null
            });
        }

        booking.moneybagSessionId = responseData.data.session_id;
        await booking.save();

        return res.status(200).json({
            success: true,
            checkoutUrl: responseData.data.checkout_url,
            orderId: orderId
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Something went wrong"
        });
    }
};


const paymentResponse = async (req, res) => {
    try {
        const orderId = req.query.order_id;
        const transactionId = req.query.transaction_id;

        const failureUrl = `${FRONTEND_URL}/payment-result?status=failed`;

        if (!orderId || !transactionId) {
            return res.redirect(failureUrl);
        }

        const booking = await BookingModel.findOne({
            moneybagOrderId: orderId
        });

        if (!booking) {
            return res.redirect(failureUrl);
        }

        if (String(booking.moneybagTransactionId) === String(transactionId)) {
            return res.redirect(
                `${FRONTEND_URL}/payment-result?status=success&bookingId=${booking._id}`
            );
        }

        const response = await fetch(
            `${MONEYBAG_URL}/api/v2/payments/verify/${encodeURIComponent(transactionId)}`,
            {
                method: "GET",
                headers: {
                    "X-Merchant-API-Key": process.env.MONEYBAG_API_KEY,
                    "Content-Type": "application/json"
                }
            }
        );

        const responseData = await response.json();
        const paymentData = responseData.data;

        const verifiedAmount = Number(paymentData?.amount);
        const expectedAmount = Number(booking.totalAmount);

        if (
            response.ok &&
            responseData.success === true &&
            paymentData &&
            paymentData.verified === true &&
            String(paymentData.transaction_id) === String(transactionId) &&
            paymentData.status === "SUCCESS" &&
            String(paymentData.order_id) === String(booking.moneybagOrderId) &&
            Number.isFinite(verifiedAmount) &&
            verifiedAmount > 0 &&
            verifiedAmount === expectedAmount &&
            paymentData.currency === "BDT"
        ) {
            const currentPaidAmount = Number(booking.paidAmount || 0);

            booking.paidAmount = currentPaidAmount + verifiedAmount;

            if (booking.paidAmount >= expectedAmount) {
                booking.paymentStatus = "Paid";
            } else {
                booking.paymentStatus = "Partially Paid";
            }

            booking.moneybagTransactionId = transactionId;

            await booking.save();

            await sendBookingReceipt(booking);

            return res.redirect(
                `${FRONTEND_URL}/payment-result?status=success&bookingId=${booking._id}`
            );
        }

        return res.redirect(failureUrl);

    } catch (error) {
        return res.redirect(
            `${FRONTEND_URL}/payment-result?status=failed`
        );
    }
};

module.exports = { initiatePayment, paymentResponse };
