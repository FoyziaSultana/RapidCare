
import { Bell, CheckCheck } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./notification.css";

function Notification() {

    const navigate = useNavigate();
    const notificationRef = useRef(null);

    const [showNotifications, setShowNotifications] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    const fetchNotifications = async () => {

        const token = localStorage.getItem("token");

        if (!token) return;

        try {

            const response = await fetch(`${import.meta.env.VITE_API_URL}/notification/my-notifications`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (data.success) {
                setNotifications(data.notifications);
                setUnreadCount(data.unreadCount);
            }

        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {

        fetchNotifications();

        const interval = setInterval(() => {
            fetchNotifications();
        }, 5000);

        return () => clearInterval(interval);

    }, []);

    useEffect(() => {

        const handleOutsideClick = (event) => {

            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setShowNotifications(false);
            }

        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };

    }, []);

    const handleReadNotification = async (notificationId) => {

        const token = localStorage.getItem("token");

        try {

            const response = await fetch(`${import.meta.env.VITE_API_URL}/notification/read/${notificationId}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (data.success) {

                setNotifications(previous =>
                    previous.map(notification =>
                        notification._id === notificationId ? { ...notification, isRead: true } : notification
                    )
                );

                setUnreadCount(previous => Math.max(0, previous - 1));

            }

        } catch (error) {
            console.log(error);
        }
    };

    const handleReadAll = async () => {

        const token = localStorage.getItem("token");

        try {

            const response = await fetch(`${import.meta.env.VITE_API_URL}/notification/read-all`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (data.success) {

                setNotifications(previous =>
                    previous.map(notification => ({
                        ...notification,
                        isRead: true
                    }))
                );

                setUnreadCount(0);

            }

        } catch (error) {
            console.log(error);
        }
    };

    const formatDate = (date) => {

        const now = new Date();
        const notificationDate = new Date(date);

        const seconds = Math.floor((now - notificationDate) / 1000);

        if (seconds < 60) {
            return "Just now";
        }

        const minutes = Math.floor(seconds / 60);

        if (minutes < 60) {
            return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
        }

        const hours = Math.floor(minutes / 60);

        if (hours < 24) {
            return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
        }

        if (hours < 48) {
            return `Yesterday, ${notificationDate.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric"
            })}`;
        }

        return notificationDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        });

    };

    return (

        <div className="notification-container" ref={notificationRef}>

            <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="notification-bell"
            >

                <Bell size={19} />

                {unreadCount > 0 && (
                    <span className="notification-badge">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}

            </button>

            {showNotifications && (

                <div className="notification-dropdown">

                    <div className="notification-header">

                        <h3>Notifications</h3>

                        {unreadCount > 0 && (
                            <button
                                onClick={handleReadAll}
                                className="mark-all-button"
                            >
                                <CheckCheck size={16} />
                                Mark all as read
                            </button>
                        )}

                    </div>

                    <div className="notification-list">

                        {notifications.length === 0 ? (

                            <div className="notification-empty">

                                <Bell size={28} />

                                <p>No notifications yet</p>

                            </div>

                        ) : (

                            notifications.map(notification => (

                                <div
                                    key={notification._id}
                                    onClick={() => {

                                        if (!notification.isRead) {
                                            handleReadNotification(notification._id);
                                        }

                                        setShowNotifications(false);

                                        if (notification.type?.startsWith("Booking")) {
                                            navigate("/my-bookings");
                                        }

                                    }}
                                    className={`notification-item ${!notification.isRead ? "unread" : ""}`}
                                >

                                    <div className="notification-item-header">

                                        <p className="notification-title">
                                            {notification.title}
                                        </p>

                                        {!notification.isRead && (
                                            <span className="notification-dot"></span>
                                        )}

                                    </div>

                                    <p className="notification-message">
                                        {notification.message}
                                    </p>

                                    {notification.type?.startsWith("Booking") && (
                                        <span className="notification-action-link">
                                            View My Bookings →
                                        </span>
                                    )}

                                    <p className="notification-date">
                                        {formatDate(notification.createdAt)}
                                    </p>

                                </div>

                            ))

                        )}

                    </div>

                </div>

            )}

        </div>

    );

}

export default Notification;
