
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { createBooking, getMyBookings, getHospitalBookings, updateBookingStatus } = require("../controllers/bookingController");

router.post("/create", authMiddleware, createBooking);

router.get("/my-bookings", authMiddleware, getMyBookings);

router.get("/hospital-bookings", authMiddleware, getHospitalBookings);

router.put("/update-status/:bookingId", authMiddleware, updateBookingStatus);

module.exports = router;
