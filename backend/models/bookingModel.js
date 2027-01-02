
const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
    },

    hospitalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "HospitalInformations",
        required: true
    },
    bookingSource: {
        type: String,
        enum: ["Online", "Offline"],
        default: "Online",
        required: true
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    },

    bookingType: {
        type: String,
        enum: ["Bed", "MedicalResource", "Doctor", "Ambulance", "Blood"],
        required: true
    },

    bedId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Beds"
    },

    resourceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "medicalResources"
    },

    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctors"
    },

    ambulanceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ambulances"
    },

    bloodId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "bloods"
    },

    patientName: {
        type: String,
        required: true
    },

    patientPhone: {
        type: String,
        required: true
    },

    startDate: {
        type: Date
    },

    endDate: {
        type: Date
    },

    acceptedAt: {
        type: Date
    },

    paymentDeadline: {
        type: Date
    },

    appointmentDate: {
        type: Date
    },

    quantity: {
        type: Number,
        default: 1,
        min: 1,
        required: true
    },

    duration: {
        type: Number,
        min: 0
    },

    durationUnit: {
        type: String,
        enum: ["Hour", "Day"]
    },

    pickupLocation: {
        type: String
    },

    destination: {
        type: String
    },

    distanceKm: {
        type: Number,
        min: 0
    },

    unitPrice: {
        type: Number,
        required: true,
        min: 0
    },

    baseFare: {
        type: Number,
        default: 0,
        min: 0
    },

    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    paidAmount: {
        type: Number,
        default: 0
    },

    paymentStatus: {
        type: String,
        enum: ["Pending", "Partially Paid", "Paid"],
        default: "Pending"
    },

    moneybagOrderId: {
        type: String
    },

    moneybagSessionId: {
        type: String
    },

    moneybagTransactionId: {
        type: String
    },
    
    paymentTransactions: [
        {
            orderId: {
                type: String
            },

            transactionId: {
                type: String
            },

            amount: {
                type: Number,
                required: true
            },

            paidAt: {
                type: Date,
                default: Date.now
            },

            receiptEmailSent: {
                type: Boolean,
                default: false
            }
        }
    ],

    receiptEmailSent: {
        type: Boolean,
        default: false
    },

    bookingStatus: {
        type: String,
        enum: [
            "Pending",
            "Accepted",
            "Rejected",
            "Cancelled",
            "Completed"
        ],
        default: "Pending"
    }

}, { timestamps: true });

const BookingModel = mongoose.model("Bookings", bookingSchema);

module.exports = BookingModel;
