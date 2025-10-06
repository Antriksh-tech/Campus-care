const Admin = require("../models/admin");

// Register admin
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, username, password } = req.body;
    const existing = await Admin.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(400).json({ error: "Email or username already registered" });

    const admin = new Admin({ name, email, username, password });
    await admin.save();
    res.status(201).json({ _id: admin._id, name: admin.name, email: admin.email, username: admin.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Login admin
exports.loginAdmin = async (req, res) => {
  try {
    const { email, username, password } = req.body;

    const admin = await Admin.findOne({
      $or: [{ email }, { username }],
      password
    });

    if (!admin) return res.status(400).json({ error: "Invalid credentials" });

    res.json({ _id: admin._id, name: admin.name, email: admin.email, username: admin.username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
