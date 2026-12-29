const express = require("express");
const { commonSearch } = require("../controllers/search&filterController");
const router = express.Router();

router.get("/common", commonSearch);

module.exports = router;