
const mongoose = require("mongoose");

const doctorSchema = new mongoose.Schema({

    hospitalId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "HospitalInformations",
        required: true
    },

    doctorName: {
        type: String,
        required: true
    },

    doctorRegistrationNo: {
        type: String,
        required: true
    },

    specialization: {
        type: String,
        required: true
    },

    experiance: {
        type: Number,
        required: true
    },

    doctorPhone: {
        type: String,
        required: true
    },

    doctorEmail: {
        type: String,
        required: true
    },
    
    appointmentFee: {
        type: Number,
        required: true,
        min: 0
    },

    available: {
        type: Boolean,
        default: true
    }

}, { timestamps: true });

const DoctorModel = mongoose.model("Doctors", doctorSchema);

module.exports = DoctorModel;