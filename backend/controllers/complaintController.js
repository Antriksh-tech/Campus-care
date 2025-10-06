const Complaint = require("../models/complaint");

// Create complaint
exports.createComplaint = async (req, res) => {
  try {
    const { studentId, studentName, title, description, category } = req.body;
    const complaint = new Complaint({ studentId, studentName, title, description, category });
    await complaint.save();
    res.status(201).json(complaint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all complaints
exports.getComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find();
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update complaint status
exports.updateComplaintStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });

    res.json(complaint);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
