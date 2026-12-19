
import "./doctor.css";
import { handleError, handleSuccess } from "../../toastmsg";
import { ToastContainer } from "react-toastify";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Doctor() {

    const navigate = useNavigate();

    const [permissions, setPermissions] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [permissionLoading, setPermissionLoading] = useState(true);

    const token = localStorage.getItem("token");

    const getPermissions = () => {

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
            .catch(error => { })
            .finally(() => {
                setPermissionLoading(false);
            });

    };

    const hasPermission = (permissionName) => {
        return permissions.includes(permissionName);
    };

    const getAllDoctors = async () => {

        try {

            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/doctor/view`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json();

            if (result.success) {
                setDoctors(result.doctors);
            } else {
                handleError("Failed to load doctors");
            }

        } catch (error) {

            handleError("Something went wrong");

        }

    };

    const handleDelete = async (doctorId) => {

    if (!window.confirm("Are you sure you want to delete this doctor?")) {
        return;
    }

    try {
        const response = await fetch(
            `${import.meta.env.VITE_API_URL}/doctor/delete/${doctorId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const result = await response.json();

        if (result.success) {
            handleSuccess(result.message);
            getAllDoctors();
        } else {
            handleError(result.message);
        }

    } catch (error) {
        handleError("Something went wrong");
    }

};

    useEffect(() => {

        getAllDoctors();
        getPermissions();

    }, []);

    if (permissionLoading) {
        return null;
    }

    return (
        <div className="doc-container">

            <div className="doc-list-header">

                <h2>All Doctors</h2>

                {hasPermission("add_doctor") && (

                    <button className="create-doc-btn" onClick={() => navigate("/dashboard/doctors/add")}>
                        + Add Doctor
                    </button>
                )}

            </div>

            {hasPermission("view_doctor") ? (

                <div className="doc-table-card">

                    <table className="doc-table">

                        <thead>
                            <tr>
                                <th>SL</th>
                                <th>Doctor Name</th>
                                <th>Registration No</th>
                                <th>Specialization</th>
                                <th>Experience</th>
                                <th>Phone</th>
                                <th>Email</th>
                                <th>Availability</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {doctors.length > 0 ? (

                                doctors.map((doctor, index) => (

                                    <tr key={doctor._id}>

                                        <td>{index + 1}</td>

                                        <td>{doctor.doctorName}</td>

                                        <td>{doctor.doctorRegistrationNo}</td>

                                        <td>{doctor.specialization}</td>

                                        <td>{doctor.experiance} Years</td>

                                        <td>{doctor.doctorPhone}</td>

                                        <td>{doctor.doctorEmail}</td>

                                        <td>
                                            {doctor.available ? "Available" : "Unavailable"}
                                        </td>
                                        <td>
                                            {hasPermission("update_doctor") && (
                                                <button className="edit-btn"
                                                    onClick={() => navigate(`/dashboard/doctors/update/${doctor._id}`)}
                                                >
                                                    Edit
                                                </button>
                                            )}

                                            {hasPermission("delete_doctor") && (
                                                <button className="delete-btn" onClick={() => handleDelete(doctor._id)}>
                                                    Delete
                                                </button>
                                            )}
                                        </td>

                                    </tr>

                                ))

                            ) : (

                                <tr>
                                    <td colSpan="8">
                                        No doctor records found.
                                    </td>
                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>

            ) : (

                <p></p>

            )}

            <ToastContainer />

        </div>

    );

}

export default Doctor;
