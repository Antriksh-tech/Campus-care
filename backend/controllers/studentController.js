const Student = require("../models/student");

// Register
exports.registerStudent = async (req, res) => {
  try {
    const { name, email, username, password } = req.body;
    const student = new Student({ name, email, username, password });
    await student.save();
    res.status(201).json(student);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Login
exports.loginStudent = async (req, res) => {
  try {
    const { email, password } = req.body;
    const student = await Student.findOne({ email, password });
    if (!student) return res.status(400).json({ error: "Invalid credentials" });
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
