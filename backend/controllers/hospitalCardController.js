const HospitalModel = require("../models/HospitalRegisterModel");
const BedModel = require("../models/hospitalBedModel");
const AmbulanceModel = require("../models/ambulanceModel");

const getApprovedHospitals = async (req, res) => {

    try {

        const hospitals = await HospitalModel.find({
            status: "approved"
        });

        const hospitalList = await Promise.all(

            hospitals.map(async (hospital) => {

                const beds = await BedModel.find({
                    hospitalId: hospital._id
                });

                const ambulances = await AmbulanceModel.countDocuments({
                    hospitalId: hospital._id
                });

                const bedInfo = {
                    General: 0,
                    Cabin: 0,
                    ICU: 0,
                    NICU: 0,
                    CCU: 0
                };

                beds.forEach((bed) => {

                    bedInfo[bed.bedType] += bed.availableBeds;

                });

                return {
                    _id: hospital._id,
                    hospitalName: hospital.hospitalName,
                    hospitalType: hospital.hospitalType,
                    hospitalAddress: hospital.hospitalAddress,
                    hospitalPhone: hospital.hospitalPhone,
                    hospitalLocation: hospital.hospitalLocation,
                    bedInfo,
                    ambulances
                };

            })

        );

        return res.status(200).json({ message: "Approved hospitals fetched successfully!", success: true, hospitals: hospitalList });

    } catch (error) {

        return res.status(500).json({ message: "Server error", success: false });

    }

};
const getHospitalDetails = async (req, res) => {

    try {

        const { hospitalId } = req.params;

        const hospital = await HospitalModel.findOne({ _id: hospitalId, status: "approved" });

        if (!hospital) {
            return res.status(404).json({ message: "Hospital not found!", success: false });
        }

        return res.status(200).json({ message: "Hospital details fetched successfully", success: true, hospital });

    } catch (error) {

        return res.status(500).json({ message: "Server error", success: false });

    }

};
module.exports = { getApprovedHospitals, getHospitalDetails };