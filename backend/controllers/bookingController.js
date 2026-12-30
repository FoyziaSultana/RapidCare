
const BookingModel = require("../models/bookingModel");
const BedModel = require("../models/hospitalBedModel");
const MedicalResourceModel = require("../models/medicalResourceModel");
const DoctorModel = require("../models/doctorModel");
const AmbulanceModel = require("../models/ambulanceModel");
const BloodModel = require("../models/bloodModel");
const HospitalModel = require("../models/HospitalRegisterModel");
const UserModel = require("../models/userSchema");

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
        throw new Error( data.error?.message || "Unable to calculate ambulance distance" );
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

        if ( !bookingType || !patientName || typeof patientName !== "string" || !patientName.trim() ||
            !patientPhone || typeof patientPhone !== "string" || !patientPhone.trim() )
        {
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
            if ( !ambulanceId || !pickupLocation || !destination || typeof pickupLocation !== "string" ||
                typeof destination !== "string" || !pickupLocation.trim() || !destination.trim() )
            {
                return res.status(400).json({ success: false, message: "Please provide ambulance, pickup and destination" });
            }

            service = await AmbulanceModel.findById(ambulanceId);

            if (!service) {
                return res.status(404).json({ success: false, message: "Ambulance not found" });
            }

            distanceKm = await getRoadDistance( pickupLocation.trim(), destination.trim() );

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

        if ( !Number.isFinite(unitPrice) || unitPrice < 0 || !Number.isFinite(totalAmount) || totalAmount < 0 )
        {
            return res.status(400).json({ success: false, message: "Invalid service price" });
        }

        if ( bookingType === "Ambulance" && (!Number.isFinite(baseFare) || baseFare < 0) )
        {
            return res.status(400).json({ success: false, message: "Invalid ambulance fare" });
        }

        const booking = new BookingModel({ userId: req.user._id, hospitalId: service.hospitalId, bookingType,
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

        const booking = await BookingModel.findOne({
            _id: req.params.bookingId,
            hospitalId: user.hospitalId
        });

        if (!booking) {
            return res.status(404).json({ success: false, message: "Booking not found" });
        }

        const oldStatus = booking.bookingStatus;

        if (oldStatus === "Pending") {
            if (!["Accepted", "Rejected", "Cancelled"].includes(bookingStatus)) {
                return res.status(400).json({ success: false, message: "Invalid status change" });
            }
        } else if (oldStatus === "Accepted") {
            if (!["Completed", "Cancelled"].includes(bookingStatus)) {
                return res.status(400).json({ success: false, message: "Invalid status change" });
            }
        } else {
            return res.status(400).json({ success: false, message: "Booking status cannot be changed" });
        }

        if (oldStatus === "Pending" && bookingStatus === "Accepted") {

            if (booking.bookingType === "Bed") {
                const bed = await BedModel.findOne({
                    _id: booking.bedId,
                    hospitalId: user.hospitalId
                });

                if (!bed || bed.availableBeds < 1) {
                    return res.status(400).json({ success: false, message: "Bed is not available" });
                }

                bed.availableBeds -= 1;
                bed.occupiedBeds += 1;
                await bed.save();
            }

            else if (booking.bookingType === "MedicalResource") {
                const resource = await MedicalResourceModel.findOne({
                    _id: booking.medicalResourceId,
                    hospitalId: user.hospitalId
                });

                if (!resource || resource.availableMedicalResource < 1) {
                    return res.status(400).json({ success: false, message: "Medical resource is not available" });
                }

                resource.availableMedicalResource -= 1;
                resource.occupiedMedicalResource += 1;
                await resource.save();
            }

            else if (booking.bookingType === "Blood") {
                const blood = await BloodModel.findOne({
                    _id: booking.bloodId,
                    hospitalId: user.hospitalId
                });

                if (!blood || blood.availableBags < 1) {
                    return res.status(400).json({
                        success: false,
                        message: "Blood is not available"
                    });
                }

                blood.availableBags -= 1;
                await blood.save();
            }

            else if (booking.bookingType === "Ambulance") {
                const ambulance = await AmbulanceModel.findOneAndUpdate(
                    {
                        _id: booking.ambulanceId,
                        hospitalId: user.hospitalId,
                        availabilityStatus: "Available"
                    },
                    {
                        availabilityStatus: "Unavailable"
                    },
                    {
                        new: true
                    }
                );

                if (!ambulance) {
                    return res.status(400).json({ success: false, message: "Ambulance is not available" });
                }
            }

            booking.acceptedAt = new Date();
        }

        if (oldStatus === "Accepted" && bookingStatus === "Completed") {

            if (booking.bookingType === "Bed") {
                const bed = await BedModel.findOne({
                    _id: booking.bedId,
                    hospitalId: user.hospitalId
                });

                if (!bed) {
                    return res.status(404).json({ success: false, message: "Bed not found" });
                }

                const startDate = new Date(booking.startDate);
                const endDate = new Date();

                if (endDate < startDate) {
                    return res.status(400).json({ success: false, message: "Booking cannot be completed before the admission date" });
                }

                const duration = Math.max( 1, Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) );

                booking.endDate = endDate;
                booking.totalAmount = booking.unitPrice * duration;

                bed.occupiedBeds -= 1;
                bed.availableBeds += 1;
                await bed.save();
            }

            else if (booking.bookingType === "MedicalResource") {
                const resource = await MedicalResourceModel.findOne({
                    _id: booking.medicalResourceId,
                    hospitalId: user.hospitalId
                });

                if (!resource) {
                    return res.status(404).json({ success: false, message: "Medical resource not found" });
                }

                const startDate = booking.acceptedAt || booking.createdAt;
                const endDate = new Date();

                const duration = Math.max( 1, Math.ceil((endDate - new Date(startDate)) / (1000 * 60 * 60)) );

                booking.endDate = endDate;
                booking.totalAmount = booking.unitPrice * duration;

                resource.occupiedMedicalResource -= 1;
                resource.availableMedicalResource += 1;
                await resource.save();
            }

            else if (booking.bookingType === "Ambulance") {
                const ambulance = await AmbulanceModel.findOneAndUpdate(
                    {
                        _id: booking.ambulanceId,
                        hospitalId: user.hospitalId,
                        availabilityStatus: "Unavailable"
                    },
                    {
                        availabilityStatus: "Available"
                    },
                    {
                        new: true
                    }
                );

                if (!ambulance) {
                    return res.status(400).json({ success: false, message: "Ambulance availability could not be updated"  });
                }
            }
        }

        if (oldStatus === "Accepted" && bookingStatus === "Cancelled") {

            if (booking.bookingType === "Bed") {
                const bed = await BedModel.findOne({
                    _id: booking.bedId,
                    hospitalId: user.hospitalId
                });

                if (bed) {
                    bed.occupiedBeds -= 1;
                    bed.availableBeds += 1;
                    await bed.save();
                }
            }

            else if (booking.bookingType === "MedicalResource") {
                const resource = await MedicalResourceModel.findOne({
                    _id: booking.medicalResourceId,
                    hospitalId: user.hospitalId
                });

                if (resource) {
                    resource.occupiedMedicalResource -= 1;
                    resource.availableMedicalResource += 1;
                    await resource.save();
                }
            }

            else if (booking.bookingType === "Blood") {
                const blood = await BloodModel.findOne({
                    _id: booking.bloodId,
                    hospitalId: user.hospitalId
                });

                if (blood) {
                    blood.availableBags += 1;
                    await blood.save();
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
                        availabilityStatus: "Available"
                    },
                    {
                        new: true
                    }
                );

                if (!ambulance) {
                    return res.status(400).json({ success: false, message: "Ambulance availability could not be updated" });
                }
            }
        }

        booking.bookingStatus = bookingStatus;
        await booking.save();

        return res.status(200).json({ success: true, message: `Booking ${bookingStatus.toLowerCase()} successfully`, booking });

    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = { createBooking, getMyBookings, getHospitalBookings, updateBookingStatus };
