
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const permissionMiddleware = require("../middleware/permissionMiddlewareForaccess");
const { createBooking, getMyBookings, getHospitalBookings, updateBookingStatus, createOfflineBooking, collectOfflinePayment, expireUnpaidBookings, cancelMyBooking } = require("../controllers/bookingController");
const { initiatePayment, paymentResponse } = require("../controllers/paymentController");

router.post("/create", authMiddleware, createBooking);

router.get("/my-bookings", authMiddleware, getMyBookings);

router.get("/hospital-bookings", authMiddleware, permissionMiddleware("View Hospital Bookings"), getHospitalBookings);

router.put("/update-status/:bookingId", authMiddleware,  permissionMiddleware("Update Booking Status"), updateBookingStatus);

router.post("/initiate-payment", authMiddleware, initiatePayment);

router.post("/payment-response", paymentResponse);

router.get("/payment-response", paymentResponse);

router.post( "/offline-create", authMiddleware, permissionMiddleware("Create Offline Booking"), createOfflineBooking );

router.put("/collect-payment/:bookingId", authMiddleware, permissionMiddleware("Update Booking Status"), collectOfflinePayment);

router.get("/expire-unpaid-bookings", expireUnpaidBookings);

router.put("/cancel-my-booking/:bookingId", authMiddleware, cancelMyBooking);

module.exports = router;
