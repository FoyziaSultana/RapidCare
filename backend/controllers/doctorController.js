const DoctorModel = require("../models/doctorModel");
const UserModel = require("../models/userSchema");

const addDoctor = async (req, res) => {

    try {
        const user = await UserModel.findById(req.user._id);

        const hospitalId = user.hospitalId;

        const doctors = req.body.doctors.map((doctor) => ({
            ...doctor,
            hospitalId
        }));

        await DoctorModel.insertMany(doctors);

        return res.status(201).json({ message: "Doctors added successfully", success: true });

    } catch (error) {
        return res.status(500).json({ message: "Server error", success: false });
    }
};

const getAllDoctors = async (req, res) => {

    try {
        const user = await UserModel.findById(req.user._id);

        const hospitalId = user.hospitalId;

        const doctors = await DoctorModel.find({
            hospitalId: hospitalId
        });

        return res.status(200).json({ message: "Doctors fetched successfully",
            success: true, doctors
        });

    } catch (error) {
        return res.status(500).json({message: "Server error", success: false });
    }

};

const updateDoctor = async (req, res) => {

    try {
        const { doctorId } = req.params;

        const user = await UserModel.findById(req.user._id);

        const doctor = await DoctorModel.findOne({
            _id: doctorId,
            hospitalId: user.hospitalId
        });

        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found", success: false });
        }

        const { doctorName, doctorRegistrationNo, specialization, experiance,
            doctorPhone, doctorEmail, available, appointmentFee
        } = req.body;

        doctor.doctorName = doctorName;
        doctor.doctorRegistrationNo = doctorRegistrationNo;
        doctor.specialization = specialization;
        doctor.experiance = experiance;
        doctor.doctorPhone = doctorPhone;
        doctor.doctorEmail = doctorEmail;
        doctor.available = available;
        doctor.appointmentFee = Number(appointmentFee);

        await doctor.save();

        return res.status(200).json({
            message: "Doctor updated successfully",
            success: true, doctor
        });

    } catch (error) {
        return res.status(500).json({ message: "Server error", success: false });
    }

};


const deleteDoctor = async (req, res) => {

    try {
        const { doctorId } = req.params;

        const user = await UserModel.findById(req.user._id);

        const doctor = await DoctorModel.findOne({
            _id: doctorId,
            hospitalId: user.hospitalId
        });

        if (!doctor) {
            return res.status(404).json({ message: "Doctor not found", success: false });
        }

        await DoctorModel.findByIdAndDelete(doctorId);

        return res.status(200).json({ message: "Doctor deleted successfully", success: true });

    } catch (error) {
        return res.status(500).json({ message: "Server error", success: false });
    }

};

const getHospitalDoctors = async (req, res) => {

    try {

        const hospitalId = req.params.hospitalId;

        const doctors = await DoctorModel.find({ hospitalId: hospitalId });
            let lastUpdated = null;

        if (doctors.length > 0) {

            lastUpdated = doctors.reduce((latest, doctor) => {

                if (!latest || doctor.updatedAt > latest) {
                    return doctor.updatedAt;
                }

                return latest;

            }, null);

        }

        return res.status(200).json({ message: "Doctors fetched successfully", success: true, doctors, lastUpdated});

    } catch (error) {
        return res.status(500).json({ message: "Server error", success: false });
    }

};



module.exports = {addDoctor, getAllDoctors, updateDoctor, deleteDoctor, getHospitalDoctors};