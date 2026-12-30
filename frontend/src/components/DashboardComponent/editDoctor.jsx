
import "./doctor.css";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { handleError, handleSuccess } from "../../toastmsg";
import { ToastContainer } from "react-toastify";

function EditDoctor() {

    const { doctorId } = useParams();
    const navigate = useNavigate();

    const [doctor, setDoctor] = useState({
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
        getDoctor();
    }, []);

    const getDoctor = async () => {

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/doctor/view`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (data.success) {

                const selectedDoctor = data.doctors.find(
                    (item) => item._id === doctorId
                );

                if (selectedDoctor) {
                    setDoctor(selectedDoctor);
                } else {
                    handleError("Doctor not found");
                }

            }

        } catch (error) {
            handleError("Something went wrong");
        }

    };

    const handleChange = (e) => {

        const { name, value } = e.target;

        setDoctor({
            ...doctor,
            [name]: name === "available" ? value === "true" : value
        });

    };

    const handleUpdate = async (e) => {

        e.preventDefault();

        try {

            const token = localStorage.getItem("token");

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/doctor/update/${doctorId}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(doctor)
                }
            );

            const data = await response.json();

            if (data.success) {
                handleSuccess(data.message);

                setTimeout(() => { navigate("/dashboard/doctors"); }, 1000);

            } else {
                handleError(data.message);
            }

        } catch (error) {
            handleError("Something went wrong");
        }

    };


    return (

        <div className="doc-container">

            <div className="doc-form">

                <form onSubmit={handleUpdate}>

                    <h1>Edit Doctor</h1>

                    <div className="doc-fields">

                        <div>
                            <label>Doctor Name</label>
                            <input type="text" name="doctorName" placeholder="Enter doctor name"
                                value={doctor.doctorName} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Registration Number</label>
                            <input type="text" name="doctorRegistrationNo" placeholder="Enter registration number"
                                value={doctor.doctorRegistrationNo} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Specialization</label>
                            <select name="specialization" value={doctor.specialization} onChange={handleChange}>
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
                                value={doctor.experiance} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Phone Number</label>
                            <input type="text" name="doctorPhone" placeholder="Enter phone number"
                                value={doctor.doctorPhone} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Email</label>
                            <input type="email" name="doctorEmail" placeholder="Enter email address"
                                value={doctor.doctorEmail} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Appointment Fee (৳)</label>
                            <input type="number" name="appointmentFee" min="0" step="0.01"
                                placeholder="Enter appointment fee"
                                value={doctor.appointmentFee ?? ""} onChange={handleChange}
                            />
                        </div>

                        <div>
                            <label>Availability</label>

                            <select name="available" value={doctor.available} onChange={handleChange} >
                                <option value="true">Available</option>
                                <option value="false">Not Available</option>
                            </select>
                        </div>

                    </div>

                    <div className="btn">

                        <button type="submit">Update Doctor</button>

                        <button type="button" className="cancel-btn" onClick={() => navigate("/dashboard/doctors")}>
                            Cancel
                        </button>

                    </div>

                </form>

            </div>

            <ToastContainer />

        </div>

    );


}

export default EditDoctor;
