const mongoose = require("mongoose");
const BookingModel = require("../models/bookingModel");
const BedModel = require("../models/hospitalBedModel");
const MedicalResourceModel = require("../models/medicalResourceModel");
const DoctorModel = require("../models/doctorModel");
const AmbulanceModel = require("../models/ambulanceModel");
const BloodModel = require("../models/bloodModel");
const HospitalModel = require("../models/HospitalRegisterModel");
const UserModel = require("../models/userSchema");
const NotificationModel = require("../models/notificationModel");

const getRoadDistance = async (pickupLocation, destination) => {
    const response = await fetch(
        "https://routes.googleapis.com/directions/v2:computeRoutes",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY,
                "X-Goog-FieldMask": "routes.distanceMeters"
            },
            body: JSON.stringify({
                origin: {
                    address: pickupLocation
                },
                destination: {
                    address: destination
                },
                travelMode: "DRIVE",
                units: "METRIC"
            })
        }
    );

    const data = await response.json();

    if (!response.ok || !data.routes || !data.routes.length) {
        throw new Error(data.error?.message || "Unable to calculate ambulance distance");
    }

    const distanceInMeter = data.routes[0].distanceMeters;

    return Number((distanceInMeter / 1000).toFixed(2));
};


const createBooking = async (req, res) => {
    try {
        const { bookingType, bedId, resourceId, doctorId, ambulanceId, bloodId, patientName,
            patientPhone, startDate, appointmentDate, quantity, pickupLocation, destination
        } = req.body;

        const bookingQuantity = Number(quantity || 1);

        if (!bookingType || !patientName || typeof patientName !== "string" || !patientName.trim() ||
            !patientPhone || typeof patientPhone !== "string" || !patientPhone.trim()) {
            return res.status(400).json({ success: false, message: "Please provide all required information" });
        }

        if (!Number.isInteger(bookingQuantity) || bookingQuantity < 1) {
            return res.status(400).json({ success: false, message: "Please enter a valid quantity" });
        }

        let service;
        let unitPrice = 0;
        let totalAmount = 0;
        let baseFare = 0;
        let distanceKm = 0;
        let extraBookingData = {};

        if (bookingType === "Bed") {
            if (!bedId || !startDate) {
                return res.status(400).json({ success: false, message: "Please provide bed and admission date" });
            }

            service = await BedModel.findById(bedId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Bed not found" });
            }

            if (service.availableBeds < bookingQuantity) {
                return res.status(400).json({ success: false, message: "Not enough beds available" });
            }

            const start = new Date(startDate);

            if (isNaN(start.getTime())) {
                return res.status(400).json({ success: false, message: "Invalid admission date" });
            }

            unitPrice = Number(service.pricePerDay);
            totalAmount = unitPrice * bookingQuantity;

            extraBookingData = { bedId: service._id, startDate: start, duration: 1, durationUnit: "Day" };
        }

        else if (bookingType === "MedicalResource") {
            if (!resourceId) {
                return res.status(400).json({ success: false, message: "Please select a medical resource" });
            }

            service = await MedicalResourceModel.findById(resourceId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Medical resource not found" });
            }

            if (service.availableMedicalResource < bookingQuantity) {
                return res.status(400).json({ success: false, message: "Not enough medical resources available" });
            }

            unitPrice = Number(service.pricePerHour);
            totalAmount = unitPrice * bookingQuantity;

            extraBookingData = { resourceId: service._id, duration: 1, durationUnit: "Hour" };
        }

        else if (bookingType === "Doctor") {
            if (!doctorId || !appointmentDate) {
                return res.status(400).json({ success: false, message: "Please provide doctor and appointment date" });
            }

            service = await DoctorModel.findById(doctorId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Doctor not found" });
            }

            if (service.available === false) {
                return res.status(400).json({ success: false, message: "Doctor is not available" });
            }

            const appointment = new Date(appointmentDate);

            if (isNaN(appointment.getTime()) || appointment <= new Date()) {
                return res.status(400).json({ success: false, message: "Please provide a valid appointment date" });
            }

            unitPrice = Number(service.appointmentFee);
            totalAmount = unitPrice;

            extraBookingData = { doctorId: service._id, appointmentDate: appointment, quantity: 1 };
        }

        else if (bookingType === "Ambulance") {
            if (!ambulanceId || !pickupLocation || !destination || typeof pickupLocation !== "string" ||
                typeof destination !== "string" || !pickupLocation.trim() || !destination.trim()) {
                return res.status(400).json({ success: false, message: "Please provide ambulance, pickup and destination" });
            }

            service = await AmbulanceModel.findById(ambulanceId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Ambulance not found" });
            }

            distanceKm = await getRoadDistance(pickupLocation.trim(), destination.trim());

            baseFare = Number(service.baseFare);
            unitPrice = Number(service.pricePerKm);
            totalAmount = baseFare + (distanceKm * unitPrice);

            extraBookingData = {
                ambulanceId: service._id, pickupLocation: pickupLocation.trim(),
                destination: destination.trim(), distanceKm, quantity: 1
            };
        }

        else if (bookingType === "Blood") {
            if (!bloodId) {
                return res.status(400).json({ success: false, message: "Please select blood" });
            }

            service = await BloodModel.findById(bloodId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Blood record not found" });
            }

            if (service.availableBags < bookingQuantity) {
                return res.status(400).json({ success: false, message: "Not enough blood units available" });
            }

            unitPrice = Number(service.pricePerBag);
            totalAmount = unitPrice * bookingQuantity;

            extraBookingData = { bloodId: service._id };
        }

        else {
            return res.status(400).json({ success: false, message: "Invalid booking type" });
        }

        const hospital = await HospitalModel.findById(service.hospitalId);

        if (!hospital || hospital.status !== "approved") {
            return res.status(400).json({ success: false, message: "Hospital is not approved" });
        }

        if (!Number.isFinite(unitPrice) || unitPrice < 0 || !Number.isFinite(totalAmount) || totalAmount < 0) {
            return res.status(400).json({ success: false, message: "Invalid service price" });
        }

        if (bookingType === "Ambulance" && (!Number.isFinite(baseFare) || baseFare < 0)) {
            return res.status(400).json({ success: false, message: "Invalid ambulance fare" });
        }

        const booking = new BookingModel({
            userId: req.user._id, hospitalId: service.hospitalId, bookingType,
            patientName: patientName.trim(), patientPhone: patientPhone.trim(), quantity: bookingQuantity,
            unitPrice, baseFare, totalAmount, ...extraBookingData
        });

        await booking.save();

        return res.status(201).json({ success: true, message: "Booking request submitted successfully", booking });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "Something went wrong" });
    }
};

const getMyBookings = async (req, res) => {
    try {
        const bookings = await BookingModel.find({
            userId: req.user._id
        })
            .populate("hospitalId", "hospitalName hospitalAddress hospitalPhone")
            .populate("bedId")
            .populate("resourceId")
            .populate("doctorId")
            .populate("ambulanceId")
            .populate("bloodId")
            .sort({ createdAt: -1 });

        return res.status(200).json({ success: true, bookings });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "Something went wrong" });
    }
};


const cancelMyBooking = async (req, res) => {
    try {
        const booking = await BookingModel.findOne({
            _id: req.params.bookingId,
            userId: req.user._id,
            bookingSource: "Online"
        });

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        if (booking.bookingStatus !== "Pending") {
            return res.status(400).json({ success: false, message: "Only pending bookings can be cancelled" });
        }

        booking.bookingStatus = "Cancelled";
        await booking.save();

        await NotificationModel.create({
            userId: req.user._id,
            hospitalId: booking.hospitalId,
            bookingId: booking._id,
            title: "Booking Cancelled",
            message: `Your ${booking.bookingType} booking has been cancelled successfully.`,
            type: "Booking Cancelled",
            isRead: false
        });

        return res.status(200).json({ success: true, message: "Booking cancelled successfully", booking });

    } catch (error) {
        return res.status(500).json({ success: false, message:"Something went wrong" });
    }
};

const getHospitalBookings = async (req, res) => {
    try {
        const user = await UserModel.findById(req.user._id);

        if (!user || !user.hospitalId) {
            return res.status(403).json({ success: false, message: "Hospital access denied" });
        }

        const bookings = await BookingModel.find({
            hospitalId: user.hospitalId
        })
            .populate("userId", "UserName UserEmail UserPhone")
            .populate("bedId")
            .populate("resourceId")
            .populate("doctorId")
            .populate("ambulanceId")
            .populate("bloodId")
            .sort({ createdAt: -1 });

        return res.status(200).json({ success: true, bookings });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "Something went wrong" });
    }
};


const updateBookingStatus = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { bookingStatus } = req.body;

        const allowedStatus = ["Accepted", "Rejected", "Cancelled", "Completed"];

        if (!allowedStatus.includes(bookingStatus)) {
            return res.status(400).json({ success: false, message: "Invalid booking status" });
        }

        const user = await UserModel.findById(req.user._id);

        if (!user || !user.hospitalId) {
            return res.status(403).json({ success: false, message: "Hospital information not found" });
        }

        let updatedBooking;
        let finalBookingStatus = bookingStatus;

        await session.withTransaction(async () => {

            const booking = await BookingModel.findOne({
                _id: req.params.bookingId,
                hospitalId: user.hospitalId
            }).session(session);

            if (!booking) {
                throw new Error("Booking not found");
            }

            const oldStatus = booking.bookingStatus;
            const bookingQuantity = Number(booking.quantity || 1);

            if (!Number.isInteger(bookingQuantity) || bookingQuantity < 1) {
                throw new Error("Invalid booking quantity");
            }

            if (oldStatus === "Pending") {
                if (!["Accepted", "Rejected", "Cancelled"].includes(bookingStatus)) {
                    throw new Error("Invalid status change");
                }
            } else if (oldStatus === "Accepted") {
                if (!["Completed", "Cancelled"].includes(bookingStatus)) {
                    throw new Error("Invalid status change");
                }
            } else {
                throw new Error("Booking status cannot be changed");
            }

            if (
                booking.bookingSource === "Online" &&
                ["Bed", "MedicalResource"].includes(booking.bookingType) &&
                booking.endDate
            ) {
                if (bookingStatus === "Completed") {
                    throw new Error("Usage has already ended and final bill has already been generated");
                }

                if (bookingStatus === "Cancelled") {
                    throw new Error("Booking cannot be cancelled after usage has ended");
                }
            }

            if (oldStatus === "Pending" && bookingStatus === "Accepted") {

                if (booking.bookingType === "Bed") {
                    const bed = await BedModel.findOneAndUpdate(
                        {
                            _id: booking.bedId,
                            hospitalId: user.hospitalId,
                            availableBeds: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                availableBeds: -bookingQuantity,
                                occupiedBeds: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!bed) {
                        throw new Error("Not enough beds available");
                    }
                }

                else if (booking.bookingType === "MedicalResource") {
                    const resource = await MedicalResourceModel.findOneAndUpdate(
                        {
                            _id: booking.resourceId,
                            hospitalId: user.hospitalId,
                            availableMedicalResource: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                availableMedicalResource: -bookingQuantity,
                                occupiedMedicalResource: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!resource) {
                        throw new Error("Not enough medical resources available");
                    }
                }

                else if (booking.bookingType === "Blood") {
                    const blood = await BloodModel.findOneAndUpdate(
                        {
                            _id: booking.bloodId,
                            hospitalId: user.hospitalId,
                            availableBags: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                availableBags: -bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!blood) {
                        throw new Error("Not enough blood units available");
                    }
                }

                else if (booking.bookingType === "Ambulance") {
                    const ambulance = await AmbulanceModel.findOneAndUpdate(
                        {
                            _id: booking.ambulanceId,
                            hospitalId: user.hospitalId,
                            availabilityStatus: "Available"
                        },
                        {
                            $set: { availabilityStatus: "Unavailable" }
                        },
                        { new: true, session }
                    );

                    if (!ambulance) {
                        throw new Error("Ambulance is not available");
                    }
                }

                booking.acceptedAt = new Date();

                if (
                    booking.bookingSource === "Online" &&
                    ["Bed", "MedicalResource", "Blood"].includes(booking.bookingType)
                ) {
                    booking.paymentDeadline = new Date(Date.now() + 15 * 60 * 1000);
                } else {
                    booking.paymentDeadline = null;
                }
            }

            if (oldStatus === "Accepted" && bookingStatus === "Completed") {

                if (booking.bookingType === "Bed") {
                    const startDate = new Date(booking.startDate);
                    const endDate = new Date();

                    if (isNaN(startDate.getTime()) || endDate < startDate) {
                        throw new Error("Booking cannot be completed before the admission date");
                    }

                    const duration = Math.max(1, Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)));

                    const bed = await BedModel.findOneAndUpdate(
                        {
                            _id: booking.bedId,
                            hospitalId: user.hospitalId,
                            occupiedBeds: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                occupiedBeds: -bookingQuantity,
                                availableBeds: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!bed) {
                        throw new Error("Bed inventory could not be updated");
                    }

                    booking.endDate = endDate;
                    booking.duration = duration;
                    booking.durationUnit = "Day";
                    booking.totalAmount = booking.unitPrice * duration * bookingQuantity;

                    if (booking.bookingSource === "Online") {
                        booking.paymentDeadline = null;
                    }
                }

                else if (booking.bookingType === "MedicalResource") {
                    const startDate = new Date(booking.acceptedAt || booking.createdAt);
                    const endDate = new Date();

                    const duration = Math.max(1, Math.ceil((endDate - startDate) / (1000 * 60 * 60)));

                    const resource = await MedicalResourceModel.findOneAndUpdate(
                        {
                            _id: booking.resourceId,
                            hospitalId: user.hospitalId,
                            occupiedMedicalResource: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                occupiedMedicalResource: -bookingQuantity,
                                availableMedicalResource: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!resource) {
                        throw new Error("Medical resource inventory could not be updated");
                    }

                    booking.endDate = endDate;
                    booking.duration = duration;
                    booking.durationUnit = "Hour";
                    booking.totalAmount = booking.unitPrice * duration * bookingQuantity;

                    if (booking.bookingSource === "Online") {
                        booking.paymentDeadline = null;
                    }
                }

                else if (booking.bookingType === "Ambulance") {
                    const ambulance = await AmbulanceModel.findOneAndUpdate(
                        {
                            _id: booking.ambulanceId,
                            hospitalId: user.hospitalId,
                            availabilityStatus: "Unavailable"
                        },
                        {
                            $set: { availabilityStatus: "Available" }
                        },
                        { new: true, session }
                    );

                    if (!ambulance) {
                        throw new Error("Ambulance availability could not be updated");
                    }
                }

                const totalAmount = Number(booking.totalAmount || 0);
                const paidAmount = Number(booking.paidAmount || 0);

                if (!Number.isFinite(totalAmount) || totalAmount < 0) {
                    throw new Error("Invalid total amount");
                }

                if (!Number.isFinite(paidAmount) || paidAmount < 0) {
                    throw new Error("Invalid paid amount");
                }

                if (paidAmount > totalAmount) {
                    throw new Error("Paid amount cannot be greater than total amount");
                }

                if (paidAmount === 0) {
                    booking.paymentStatus = "Pending";
                } else if (paidAmount < totalAmount) {
                    booking.paymentStatus = "Partially Paid";
                } else {
                    booking.paymentStatus = "Paid";
                }

                if (
                    booking.bookingSource === "Online" &&
                    ["Bed", "MedicalResource"].includes(booking.bookingType) &&
                    paidAmount < totalAmount
                ) {
                    finalBookingStatus = "Accepted";
                }
            }

            if (oldStatus === "Accepted" && bookingStatus === "Cancelled") {

                if (booking.bookingType === "Bed") {
                    const bed = await BedModel.findOneAndUpdate(
                        {
                            _id: booking.bedId,
                            hospitalId: user.hospitalId,
                            occupiedBeds: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                occupiedBeds: -bookingQuantity,
                                availableBeds: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!bed) {
                        throw new Error("Bed inventory could not be updated");
                    }
                }

                else if (booking.bookingType === "MedicalResource") {
                    const resource = await MedicalResourceModel.findOneAndUpdate(
                        {
                            _id: booking.resourceId,
                            hospitalId: user.hospitalId,
                            occupiedMedicalResource: { $gte: bookingQuantity }
                        },
                        {
                            $inc: {
                                occupiedMedicalResource: -bookingQuantity,
                                availableMedicalResource: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!resource) {
                        throw new Error("Medical resource inventory could not be updated");
                    }
                }

                else if (booking.bookingType === "Blood") {
                    const blood = await BloodModel.findOneAndUpdate(
                        {
                            _id: booking.bloodId,
                            hospitalId: user.hospitalId
                        },
                        {
                            $inc: {
                                availableBags: bookingQuantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!blood) {
                        throw new Error("Blood inventory could not be updated");
                    }
                }

                else if (booking.bookingType === "Ambulance") {
                    const ambulance = await AmbulanceModel.findOneAndUpdate(
                        {
                            _id: booking.ambulanceId,
                            hospitalId: user.hospitalId,
                            availabilityStatus: "Unavailable"
                        },
                        {
                            $set: { availabilityStatus: "Available" }
                        },
                        { new: true, session }
                    );

                    if (!ambulance) {
                        throw new Error("Ambulance availability could not be updated");
                    }
                }
            }

            booking.bookingStatus = finalBookingStatus;

            await booking.save({ session });

            if (booking.userId) {
                const hospital = await HospitalModel.findById(booking.hospitalId).session(session);
                if (!hospital) {
                    throw new Error("Hospital not found");
                }

                const dueAmount = Math.max(0, Number(booking.totalAmount || 0) - Number(booking.paidAmount || 0));

                const notificationDetails = {
                    Accepted: {
                        title: "Booking Accepted",
                        message: booking.paymentDeadline
                            ? `Your ${booking.bookingType} booking has been accepted by ${hospital.hospitalName}. Please complete your payment within 15 minutes from My Bookings to confirm your booking.`
                            : `Your ${booking.bookingType} booking has been accepted by ${hospital.hospitalName}. You can view your booking details in My Bookings.`
                    },
                    Rejected: {
                        title: "Booking Rejected",
                        message: `Your ${booking.bookingType} booking has been rejected by ${hospital.hospitalName}.`
                    },
                    Completed: {
                        title: "Booking Completed",
                        message: `Your ${booking.bookingType} booking at ${hospital.hospitalName} has been successfully completed. Thank you for trusting RapidCare.`
                    },
                    "Payment Due": {
                        title: "Final Payment Due",
                        message: `Your ${booking.bookingType} usage at ${hospital.hospitalName} has ended. Your final bill is ৳${booking.totalAmount}. You have already paid ৳${booking.paidAmount || 0}. Please pay the remaining ৳${dueAmount} from My Bookings.`
                    },
                    Cancelled: {
                        title: "Booking Cancelled",
                        message: `Your ${booking.bookingType} booking has been cancelled.`
                    }
                };

                const notificationType = finalBookingStatus === "Accepted" && booking.endDate
                    ? "Payment Due"
                    : finalBookingStatus;

                await NotificationModel.create([{
                    userId: booking.userId,
                    hospitalId: booking.hospitalId,
                    bookingId: booking._id,
                    title: notificationDetails[notificationType].title,
                    message: notificationDetails[notificationType].message,
                    type: `Booking ${notificationType}`,
                    isRead: false
                }], { session });

            }

            updatedBooking = booking;
        });

        const dueAmount = Math.max(0, Number(updatedBooking.totalAmount || 0) - Number(updatedBooking.paidAmount || 0));

        return res.status(200).json({
            success: true,
            message: finalBookingStatus === "Accepted" && updatedBooking.endDate
                ? "Usage completed. Remaining payment is due"
                : `Booking ${finalBookingStatus.toLowerCase()} successfully`,
            booking: updatedBooking,
            dueAmount
        });

    } catch (error) {
        const statusCode = error.message === "Booking not found" ? 404 : 400;

        return res.status(statusCode).json({ success: false, message: error.message || "Something went wrong" });
    } finally {
        await session.endSession();
    }
};



const expireUnpaidBookings = async (req, res) => {
    const session = await mongoose.startSession();

    try {

        const cronSecret = process.env.CRON_SECRET;

        if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const now = new Date();

        const expiredBookings = await BookingModel.find({
            bookingSource: "Online",
            bookingStatus: "Accepted",
            paymentStatus: "Pending",
            paidAmount: 0,
            paymentDeadline: { $lte: now },
            bookingType: { $in: ["Bed", "MedicalResource", "Blood"] }
        }).select("_id");

        let expiredCount = 0;

        for (const item of expiredBookings) {

            await session.withTransaction(async () => {

                const booking = await BookingModel.findOneAndUpdate(
                    {
                        _id: item._id,
                        bookingSource: "Online",
                        bookingStatus: "Accepted",
                        paymentStatus: "Pending",
                        paidAmount: 0,
                        paymentDeadline: { $lte: now }
                    },
                    {
                        $set: {
                            bookingStatus: "Cancelled",
                            paymentDeadline: null
                        }
                    },
                    { new: true, session }
                );

                if (!booking) {
                    return;
                }

                const quantity = Number(booking.quantity || 1);

                if (booking.bookingType === "Bed") {

                    const bed = await BedModel.findOneAndUpdate(
                        {
                            _id: booking.bedId,
                            hospitalId: booking.hospitalId,
                            occupiedBeds: { $gte: quantity }
                        },
                        {
                            $inc: {
                                occupiedBeds: -quantity,
                                availableBeds: quantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!bed) {
                        throw new Error("Bed inventory could not be released");
                    }

                } else if (booking.bookingType === "MedicalResource") {

                    const resource = await MedicalResourceModel.findOneAndUpdate(
                        {
                            _id: booking.resourceId,
                            hospitalId: booking.hospitalId,
                            occupiedMedicalResource: { $gte: quantity }
                        },
                        {
                            $inc: {
                                occupiedMedicalResource: -quantity,
                                availableMedicalResource: quantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!resource) {
                        throw new Error("Medical resource inventory could not be released");
                    }

                } else if (booking.bookingType === "Blood") {

                    const blood = await BloodModel.findOneAndUpdate(
                        {
                            _id: booking.bloodId,
                            hospitalId: booking.hospitalId
                        },
                        {
                            $inc: {
                                availableBags: quantity
                            }
                        },
                        { new: true, session }
                    );

                    if (!blood) {
                        throw new Error("Blood inventory could not be released");
                    }
                }

                expiredCount++;
            });
        }

        return res.status(200).json({ success: true, message: "Expired bookings processed successfully", expiredCount });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "Something went wrong" });
    } finally {
        await session.endSession();
    }
};



const createOfflineBooking = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { bookingType, bedId, resourceId, doctorId, ambulanceId, bloodId, patientName,
            patientPhone, startDate, appointmentDate, quantity, paidAmount, pickupLocation, destination
        } = req.body;

        const bookingQuantity = Number(quantity || 1);
        const receivedAmount = Number(paidAmount ?? 0);

        if (!bookingType || !patientName || typeof patientName !== "string" || !patientName.trim() ||
            !patientPhone || typeof patientPhone !== "string" || !patientPhone.trim()) {
            return res.status(400).json({ success: false, message: "Please provide all required information" });
        }

        if (!Number.isInteger(bookingQuantity) || bookingQuantity < 1) {
            return res.status(400).json({ success: false, message: "Please enter a valid quantity" });
        }

        if (!Number.isFinite(receivedAmount) || receivedAmount < 0) {
            return res.status(400).json({ success: false, message: "Please enter a valid paid amount" });
        }

        const user = await UserModel.findById(req.user._id);

        if (!user || !user.hospitalId) {
            return res.status(403).json({ success: false, message: "Hospital access denied" });
        }

        const hospital = await HospitalModel.findOne({
            _id: user.hospitalId,
            status: "approved"
        });

        if (!hospital) {
            return res.status(400).json({ success: false, message: "Hospital is not approved" });
        }

        let unitPrice = 0;
        let totalAmount = 0;
        let baseFare = 0;
        let distanceKm = 0;
        let extraBookingData = {};
        let inventoryUpdate = null;

        if (bookingType === "Bed") {
            if (!bedId || !startDate) {
                return res.status(400).json({ success: false, message: "Please provide bed and admission date" });
            }

            const start = new Date(startDate);

            if (isNaN(start.getTime())) {
                return res.status(400).json({ success: false, message: "Invalid admission date" });
            }

            const bed = await BedModel.findOne({ _id: bedId, hospitalId: user.hospitalId });

            if (!bed) {
                return res.status(404).json({ success: false, message: "Bed not found in your hospital" });
            }

            unitPrice = Number(bed.pricePerDay);
            totalAmount = unitPrice * bookingQuantity;

            inventoryUpdate = {
                model: BedModel,
                filter: {
                    _id: bed._id,
                    hospitalId: user.hospitalId,
                    availableBeds: { $gte: bookingQuantity }
                },
                update: {
                    $inc: {
                        availableBeds: -bookingQuantity,
                        occupiedBeds: bookingQuantity
                    }
                }
            };

            extraBookingData = {
                bedId: bed._id,
                startDate: start,
                duration: 1,
                durationUnit: "Day"
            };
        }

        else if (bookingType === "MedicalResource") {
            if (!resourceId) {
                return res.status(400).json({ success: false, message: "Please select a medical resource" });
            }

            const resource = await MedicalResourceModel.findOne({ _id: resourceId, hospitalId: user.hospitalId });

            if (!resource) {
                return res.status(404).json({ success: false, message: "Medical resource not found in your hospital" });
            }

            unitPrice = Number(resource.pricePerHour);
            totalAmount = unitPrice * bookingQuantity;

            inventoryUpdate = {
                model: MedicalResourceModel,
                filter: {
                    _id: resource._id,
                    hospitalId: user.hospitalId,
                    availableMedicalResource: { $gte: bookingQuantity }
                },
                update: {
                    $inc: {
                        availableMedicalResource: -bookingQuantity,
                        occupiedMedicalResource: bookingQuantity
                    }
                }
            };

            extraBookingData = { resourceId: resource._id, duration: 1, durationUnit: "Hour" };
        }

        else if (bookingType === "Doctor") {
            if (!doctorId || !appointmentDate) {
                return res.status(400).json({ success: false, message: "Please provide doctor and appointment date" });
            }

            const doctor = await DoctorModel.findOne({
                _id: doctorId, hospitalId: user.hospitalId, available: true
            });

            if (!doctor) {
                return res.status(404).json({ success: false, message: "Doctor is not available in your hospital" });
            }

            const appointment = new Date(appointmentDate);

            if (isNaN(appointment.getTime()) || appointment <= new Date()) {
                return res.status(400).json({ success: false, message: "Please provide a valid appointment date" });
            }

            const existingBooking = await BookingModel.findOne({
                doctorId: doctor._id,
                appointmentDate: appointment,
                bookingStatus: { $in: ["Pending", "Accepted"] }
            });

            if (existingBooking) {
                return res.status(400).json({ success: false, message: "Doctor already has a booking at this time" });
            }

            unitPrice = Number(doctor.appointmentFee);
            totalAmount = unitPrice;

            extraBookingData = {
                doctorId: doctor._id,
                appointmentDate: appointment,
                quantity: 1
            };
        }

        else if (bookingType === "Ambulance") {
            if (!ambulanceId || !pickupLocation || !destination || typeof pickupLocation !== "string" ||
                typeof destination !== "string" || !pickupLocation.trim() || !destination.trim()) {
                return res.status(400).json({ success: false, message: "Please provide ambulance, pickup and destination" });
            }

            const ambulance = await AmbulanceModel.findOne({ _id: ambulanceId, hospitalId: user.hospitalId, availabilityStatus: "Available" });

            if (!ambulance) {
                return res.status(404).json({ success: false, message: "Ambulance is not available in your hospital" });
            }

            distanceKm = await getRoadDistance(pickupLocation.trim(), destination.trim());

            baseFare = Number(ambulance.baseFare);
            unitPrice = Number(ambulance.pricePerKm);
            totalAmount = baseFare + (distanceKm * unitPrice);

            inventoryUpdate = {
                model: AmbulanceModel,
                filter: {
                    _id: ambulance._id,
                    hospitalId: user.hospitalId,
                    availabilityStatus: "Available"
                },
                update: {
                    $set: {
                        availabilityStatus: "Unavailable"
                    }
                }
            };

            extraBookingData = {
                ambulanceId: ambulance._id,
                pickupLocation: pickupLocation.trim(),
                destination: destination.trim(),
                distanceKm,
                quantity: 1
            };
        }

        else if (bookingType === "Blood") {
            if (!bloodId) {
                return res.status(400).json({ success: false, message: "Please select blood" });
            }

            const blood = await BloodModel.findOne({ _id: bloodId, hospitalId: user.hospitalId });

            if (!blood) {
                return res.status(404).json({ success: false, message: "Blood record not found in your hospital" });
            }

            unitPrice = Number(blood.pricePerBag);
            totalAmount = unitPrice * bookingQuantity;

            inventoryUpdate = {
                model: BloodModel,
                filter: {
                    _id: blood._id,
                    hospitalId: user.hospitalId,
                    availableBags: { $gte: bookingQuantity }
                },
                update: {
                    $inc: {
                        availableBags: -bookingQuantity
                    }
                }
            };

            extraBookingData = {
                bloodId: blood._id
            };
        }

        else {
            return res.status(400).json({ success: false, message: "Invalid booking type" });
        }

        if (!Number.isFinite(unitPrice) || unitPrice < 0 || !Number.isFinite(totalAmount) || totalAmount < 0) {
            return res.status(400).json({ success: false, message: "Invalid service price" });
        }

        if (receivedAmount > totalAmount) {
            return res.status(400).json({
                success: false,
                message: "Paid amount cannot be greater than initial booking amount"
            });
        }

        if (bookingType === "Ambulance" && (!Number.isFinite(baseFare) || baseFare < 0)) {
            return res.status(400).json({ success: false, message: "Invalid ambulance fare" });
        }

        await session.withTransaction(async () => {
            if (inventoryUpdate) {
                const result = await inventoryUpdate.model.updateOne(
                    inventoryUpdate.filter,
                    inventoryUpdate.update,
                    { session }
                );

                if (result.modifiedCount !== 1) {
                    throw new Error("Resource is no longer available");
                }
            }

            const booking = await BookingModel.create([{
                userId: null,
                hospitalId: user.hospitalId,
                bookingType,
                bookingSource: "Offline",
                createdBy: user._id,
                patientName: patientName.trim(),
                patientPhone: patientPhone.trim(),
                quantity: bookingQuantity,
                unitPrice,
                baseFare,
                totalAmount,
                paidAmount: receivedAmount,
                paymentStatus: receivedAmount === 0 ? "Pending" : "Partially Paid",
                bookingStatus: "Accepted",
                acceptedAt: new Date(),
                ...extraBookingData
            }], { session });

            extraBookingData = booking[0];
        });

        return res.status(201).json({
            success: true, message: "Offline booking created successfully",
            booking: extraBookingData
        });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message || "Something went wrong" });
    } finally {
        await session.endSession();
    }
};



const collectOfflinePayment = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { amountReceived } = req.body;

        const receivedAmount = Number(amountReceived);

        if (!Number.isFinite(receivedAmount) || receivedAmount <= 0) {
            return res.status(400).json({ success: false, message: "Enter a valid payment amount" });
        }

        const user = await UserModel.findById(req.user._id);

        if (!user || !user.hospitalId) {
            return res.status(403).json({ success: false, message: "Hospital information not found" });
        }

        let updatedBooking;
        let dueAmount;

        await session.withTransaction(async () => {

            const booking = await BookingModel.findOne({
                _id: req.params.bookingId,
                hospitalId: user.hospitalId,
                bookingSource: "Offline",
                bookingStatus: "Completed"
            }).session(session);

            if (!booking) {
                throw new Error("Completed offline booking not found");
            }

            const totalAmount = Number(booking.totalAmount || 0);
            const paidAmount = Number(booking.paidAmount || 0);

            if (!Number.isFinite(totalAmount) || totalAmount < 0) {
                throw new Error("Invalid total amount");
            }

            if (!Number.isFinite(paidAmount) || paidAmount < 0) {
                throw new Error("Invalid paid amount");
            }

            dueAmount = totalAmount - paidAmount;

            if (dueAmount <= 0) {
                throw new Error("No due payment remaining");
            }

            if (receivedAmount > dueAmount) {
                throw new Error("Payment cannot be greater than due amount");
            }

            booking.paidAmount = paidAmount + receivedAmount;

            if (booking.paidAmount === totalAmount) {
                booking.paymentStatus = "Paid";
            } else {
                booking.paymentStatus = "Partially Paid";
            }

            await booking.save({ session });

            updatedBooking = booking;

            dueAmount = totalAmount - Number(booking.paidAmount);
        });

        return res.status(200).json({
            success: true, message: "Payment collected successfully",
            booking: updatedBooking, dueAmount
        });

    } catch (error) {

        const statusCode = error.message === "Completed offline booking not found" ? 404 : 400;

        return res.status(statusCode).json({ success: false, message: error.message || "Something went wrong" });

    } finally {
        await session.endSession();
    }
};


module.exports = { createBooking, getMyBookings, getHospitalBookings, updateBookingStatus, createOfflineBooking, collectOfflinePayment, expireUnpaidBookings, cancelMyBooking  };
