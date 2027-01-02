
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getMyNotifications, markNotificationAsRead, markAllNotificationsAsRead } = require("../controllers/notificationController");


router.get("/my-notifications", authMiddleware, getMyNotifications);

router.put("/read/:notificationId", authMiddleware, markNotificationAsRead);

router.put("/read-all", authMiddleware, markAllNotificationsAsRead);

module.exports = router;
