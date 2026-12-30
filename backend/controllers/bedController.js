const BedModel = require('../models/hospitalBedModel');
const UserModel = require("../models/userSchema");
const HospitalModel = require("../models/HospitalRegisterModel");
const createBed = async (req, res) => {
    try {
        const { bedType, totalBeds, availableBeds, pricePerDay } = req.body;
        const user = await UserModel.findById(req.user._id);
        if (!user) {
            return res.status(404).json({
                message: "User not found!", success: false
            });
        }
        const hospitalId = user.hospitalId;
        if (!hospitalId) {
            return res.status(403).json({
                message: "You are not assigned to any hospital!", success: false
            });
        }

        if (availableBeds > totalBeds) {
            return res.status(403).json({
                message: "Available beds can not exceed total beds!", success: false
            });
        }
        const occupiedBeds = totalBeds - availableBeds;

        const bed = new BedModel({ hospitalId, bedType, totalBeds, occupiedBeds, availableBeds,  pricePerDay: Number(pricePerDay) });
        await bed.save();
        res.status(200).json({
            message: "Bed created succesfully.", success: true
        });

    } catch (error) {
        res.status(500).json({

            message: "Server error!", success: false
        });
    }

}



const viewBeds = async (req, res) => {
    try {
        let hospitalId;

        if (req.user) {
            const user = await UserModel.findById(req.user._id);
            hospitalId = user.hospitalId;
        } else {
            hospitalId = req.params.hospitalId;

            const hospital = await HospitalModel.findOne({ _id: hospitalId, status: "approved" });

            if (!hospital) {
                return res.status(404).json({ message: "Hospital not found!", success: false });
            }
        }

        const beds = await BedModel.find({ hospitalId: hospitalId });

        return res.status(200).json({
            message: "Beds information fetched successfully.", success: true, beds: beds
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error", success: false
        });
    }
};


const updateBed = async (req, res) => {
    try {
        const { bedId } = req.params;
        const { totalBeds, availableBeds, pricePerDay} = req.body;

        const bed = await BedModel.findById(bedId);

        if (!bed) {
            return res.status(404).json({ message: "Bed not found!", success: false });
        }

        bed.totalBeds = totalBeds;
        bed.availableBeds = availableBeds;
        bed.pricePerDay = Number(pricePerDay);
        const occupiedBeds = totalBeds - availableBeds;
        bed.occupiedBeds = occupiedBeds;
        await bed.save();

        res.status(200).json({
            message: "Bed updated successfully!",
            success: true,
            bed
        });

    } catch (error) {
        res.status(500).json({ message: "Server error", success: false });
    }
};

const deleteBed = async (req, res) => {
    try {
        const { bedId } = req.params;

        const bed = await BedModel.findById(bedId);

        if (!bed) {
            return res.status(404).json({ message: "Bed not found!", success: false });
        }

        await BedModel.findByIdAndDelete(bedId);

        return res.status(200).json({ message: "Bed deleted successfully!", success: true });

    } catch (error) {
        return res.status(500).json({ message: "Server error", success: false });
    }
};
module.exports = { createBed, viewBeds, updateBed, deleteBed };