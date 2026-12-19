const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const permissionMiddleware = require("../middleware/permissionMiddlewareForaccess");
const { addDoctor, getAllDoctors, updateDoctor, deleteDoctor } = require("../controllers/doctorController");

router.post("/add", authMiddleware, permissionMiddleware("add_doctor"),addDoctor);
router.get("/view", authMiddleware, permissionMiddleware("view_doctor"), getAllDoctors);
router.put("/update", authMiddleware, permissionMiddleware("update_doctor"),updateDoctor);
router.delete("/delete", authMiddleware, permissionMiddleware("delete_doctor"),deleteDoctor);

module.exports = router;