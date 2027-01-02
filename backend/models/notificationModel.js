const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    title: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    type: {
        type: String,
        default: "Booking"
    },

    hospitalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "HospitalInformations",
        required: true
    },

    bookingId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Bookings"
    },
    isRead: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const NotificationModel = mongoose.model("Notifications", notificationSchema);

module.exports = NotificationModel;