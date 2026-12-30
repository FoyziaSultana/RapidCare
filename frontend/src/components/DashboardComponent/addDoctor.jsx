
import "./doctor.css";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { handleError, handleSuccess } from "../../toastmsg";
import { ToastContainer } from "react-toastify";

function AddDoctor() {

    const navigate = useNavigate();

    const [permissions, setPermissions] = useState([]);

    const [doctorInfo, setDoctorInfo] = useState({
        doctorName: "",
        doctorRegistrationNo: "",
        specialization: "",
        experiance: "",
        doctorPhone: "",
        doctorEmail: "",
        appointmentFee: "",
        available: true
    });

    useEffect(() => {

        const token = localStorage.getItem("token");

        fetch(`${import.meta.env.VITE_API_URL}/userPermission/permissions`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    setPermissions(data.permissions);
                }
            })
            .catch(error => { });

    }, []);

    const handleChange = (e) => {

        const { name, value } = e.target;

        setDoctorInfo({
            ...doctorInfo,
            [name]: value
        });

    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/doctor/add`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        doctors: [
                            {
                                ...doctorInfo,
                                experiance: Number(doctorInfo.experiance),
                                appointmentFee: Number(doctorInfo.appointmentFee)
                            }
                        ]
                    })
                }
            );

            const result = await response.json();

            if (result.success) {

                handleSuccess(result.message || "Doctor added successfully");

                setTimeout(() => { navigate("/dashboard/doctors"); }, 700);

            } else {
                handleError(result.message || "Doctor adding failed");
            }

        } catch (error) {
            handleError(error.message);
        }

    };

    if (!permissions.includes("add_doctor")) {
        return null;
    }

    return (

        <div className="doc-container">

            <div className="doc-form">

                <form onSubmit={handleSubmit}>

                    <h1>Add Doctor</h1>

                    <div className="doc-fields">
                        <div>
                            <label>Doctor Name</label>

                            <input type="text" name="doctorName" placeholder="Enter doctor name"
                                value={doctorInfo.doctorName} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Registration Number</label>

                            <input type="text" name="doctorRegistrationNo"
                                placeholder="Enter registration number"
                                value={doctorInfo.doctorRegistrationNo} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Specialization</label>

                            <select name="specialization" value={doctorInfo.specialization} onChange={handleChange}>
                                <option value="">Select Specialization</option>
                                <option value="Cardiology">Cardiology</option>
                                <option value="Neurology">Neurology</option>
                                <option value="Medicine">Medicine</option>
                                <option value="Pediatrics">Pediatrics</option>
                                <option value="Gynecology">Gynecology</option>
                                <option value="Orthopedics">Orthopedics</option>
                                <option value="Dermatology">Dermatology</option>
                                <option value="Ophthalmology">Ophthalmology</option>
                                <option value="ENT">ENT</option>
                                <option value="Psychiatry">Psychiatry</option>
                                <option value="Urology">Urology</option>
                                <option value="Oncology">Oncology</option>
                                <option value="Nephrology">Nephrology</option>
                                <option value="Pulmonology">Pulmonology</option>
                                <option value="Gastroenterology">Gastroenterology</option>
                                <option value="Dentistry">Dentistry</option>
                                <option value="General Surgery">General Surgery</option>
                                <option value="Anesthesiology">Anesthesiology</option>
                                <option value="Emergency Medicine">Emergency Medicine</option>
                            </select>
                        </div>

                        <div>
                            <label>Experience (Years)</label>

                            <input type="number" name="experiance" placeholder="Enter experience"
                                value={doctorInfo.experiance} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Phone Number</label>

                            <input type="text" name="doctorPhone" placeholder="Enter phone number"
                                value={doctorInfo.doctorPhone} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Email</label>

                            <input type="email" name="doctorEmail" placeholder="Enter email address"
                                value={doctorInfo.doctorEmail} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Appointment Fee (৳)</label>

                            <input type="number" name="appointmentFee" min="0" step="0.01"
                                placeholder="Enter appointment fee"
                                value={doctorInfo.appointmentFee} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Availability</label>

                            <select name="available" value={doctorInfo.available}
                                onChange={(e) =>
                                    setDoctorInfo({
                                        ...doctorInfo,
                                        available: e.target.value === "true"
                                    })
                                }
                            >
                                <option value="true">Available</option>
                                <option value="false">Not Available</option>
                            </select>
                        </div>
                    </div>

                    <div className="btn">
                        <button type="submit">Add Doctor</button>

                        <button type="button" className="cancel-btn" onClick={() => navigate("/dashboard/doctors")} >
                            Cancel
                        </button>
                    </div>

                </form>

            </div>

            <ToastContainer />

        </div>

    );

}

export default AddDoctor;
