
const NotificationModel = require("../models/notificationModel");

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await NotificationModel.find({
            userId: req.user._id
        })
            .populate("hospitalId", "hospitalName")
            .sort({ createdAt: -1 })
            .limit(30);

        const unreadCount = await NotificationModel.countDocuments({ userId: req.user._id, isRead: false });

        return res.status(200).json({ success: true, notifications, unreadCount });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to load notifications." });
    }
};

const markNotificationAsRead = async (req, res) => {
    try {
        const notification = await NotificationModel.findOneAndUpdate(
            {
                _id: req.params.notificationId,
                userId: req.user._id
            },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ success: false, message: "Notification not found." });
        }

        return res.status(200).json({ success: true, message: "Notification marked as read." });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update notification." });
    }
};

const markAllNotificationsAsRead = async (req, res) => {
    try {
        await NotificationModel.updateMany(
            {
                userId: req.user._id,
                isRead: false
            },
            { isRead: true }
        );

        return res.status(200).json({ success: true, message: "All notifications marked as read." });

    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update notifications." });
    }
};

module.exports = { getMyNotifications, markNotificationAsRead, markAllNotificationsAsRead };
