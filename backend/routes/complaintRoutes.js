const express = require("express");
const router = express.Router();
const complaintController = require("../controllers/complaintController");

router.post("/", complaintController.createComplaint);
router.get("/", complaintController.getComplaints);
router.patch("/:id", complaintController.updateComplaintStatus);

module.exports = router;
