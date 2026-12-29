
const MedicalResourceModel = require("../models/medicalResourceModel");
const BedModel = require("../models/hospitalBedModel");
const BloodModel = require("../models/bloodModel");
const AmbulanceModel = require("../models/ambulanceModel");
const DoctorModel = require("../models/doctorModel");

const commonSearch = async (req, res) => {

    try {

        const { query, latitude, longitude } = req.query;

        const search = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

        const hospitalInfo = {
            path: "hospitalId",
            match: { status: "approved" },
            select: "hospitalName hospitalAddress hospitalPhone hospitalLocation"
        };

        const medicalResources = await MedicalResourceModel.find({medicalResourceName: search }).populate(hospitalInfo);

        const beds = await BedModel.find({ bedType: search }).populate(hospitalInfo);

        const bloods = await BloodModel.find({ bloodGroup: search }).populate(hospitalInfo);

        const ambulances = await AmbulanceModel.find({
            $or: [
                { vehicalNumber: search }, { ambulanceDriverName: search }, { ambulanceDriverPhone: search }
            ]
        }).populate(hospitalInfo);

        const doctors = await DoctorModel.find({
            $or: [ { doctorName: search }, { specialization: search } ]
        }).populate(hospitalInfo);

        let results = [];

        medicalResources.forEach(item => {

            if (item.hospitalId) {

                results.push({
                    category: "Medical Resource",
                    name: item.medicalResourceName,
                    available: item.availableMedicalResource,
                    status: item.availableMedicalResource > 0 ? "Available" : "Not Available",
                    hospital: item.hospitalId
                });

            }

        });

        beds.forEach(item => {

            if (item.hospitalId) {

                results.push({
                    category: "Bed",
                    name: item.bedType,
                    available: item.availableBeds,
                    status: item.availableBeds > 0 ? "Available" : "Not Available",
                    hospital: item.hospitalId
                });

            }

        });

        bloods.forEach(item => {

            if (item.hospitalId) {

                results.push({
                    category: "Blood",
                    name: item.bloodGroup,
                    available: item.availableBags,
                    status: item.availableBags > 0 ? "Available" : "Not Available",
                    hospital: item.hospitalId
                });

            }

        });

        ambulances.forEach(item => {

            if (item.hospitalId) {

                results.push({
                    category: "Ambulance",
                    name: item.vehicalNumber,
                    driverName: item.ambulanceDriverName,
                    driverPhone: item.ambulanceDriverPhone,
                    hospital: item.hospitalId
                });

            }

        });

        doctors.forEach(item => {

            if (item.hospitalId) {

                results.push({
                    category: "Doctor",
                    name: item.doctorName,
                    specialization: item.specialization,
                    phone: item.doctorPhone,
                    status: item.available ? "Available" : "Not Available",
                    hospital: item.hospitalId
                });

            }

        });

        if (latitude && longitude) {

            results = results.map(item => {

                const coordinates = item.hospital.hospitalLocation.coordinates;

                const hospitalLongitude = coordinates[0];
                const hospitalLatitude = coordinates[1];

                const R = 6371;

                const dLat = (hospitalLatitude - latitude) * Math.PI / 180;
                const dLon = (hospitalLongitude - longitude) * Math.PI / 180;

                const a =
                    Math.sin(dLat / 2) ** 2 + Math.cos(latitude * Math.PI / 180) *
                    Math.cos(hospitalLatitude * Math.PI / 180) * Math.sin(dLon / 2) ** 2;

                const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

                const distance = R * c;

                return {
                    ...item,
                    distance: distance.toFixed(2)
                };

            });

            results.sort((a, b) => a.distance - b.distance);

        }
        return res.status(200).json({ success: true, message: "Search results fetched successfully", results });

    } catch (error) {

        return res.status(500).json({ success: false, message: "Server error" });

    }

};

module.exports = { commonSearch };
