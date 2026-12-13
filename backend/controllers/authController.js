import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};

const formatUserPayload = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  address: user.address,
  department: user.department || null,
  createdAt: user.createdAt,
});

export const register = async (req, res) => {
  const { name, email, phone, address, password, confirmPassword } = req.body;

  if (!name || !email || !phone || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email, phone, and password are required.",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters long.",
    });
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Passwords do not match.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
    });
  }

  // Public registration strictly creates citizen accounts only
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    address: address ? address.trim() : "",
    password,
    role: "citizen",
  });

  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: "Citizen account registered successfully.",
    token,
    user: formatUserPayload(user),
  });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required.",
    });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select("+password")
    .populate("department", "name departmentCode contact");

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password.",
    });
  }

  const token = generateToken(user._id);

  res.json({
    success: true,
    message: "Logged in successfully.",
    token,
    user: formatUserPayload(user),
  });
};

export const getMe = async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.json({
    success: true,
    user: formatUserPayload(req.user),
    unreadNotifications: unreadCount,
  });
};

export const updateProfile = async (req, res) => {
  const { name, phone, address } = req.body;
  const user = await User.findById(req.user._id).populate(
    "department",
    "name departmentCode contact"
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found.",
    });
  }

  if (name && name.trim().length >= 2) user.name = name.trim();
  if (phone && phone.trim().length >= 7) user.phone = phone.trim();
  if (address !== undefined) user.address = address.trim();

  await user.save();

  res.json({
    success: true,
    message: "Profile updated successfully.",
    user: formatUserPayload(user),
  });
};

export const getNotifications = async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.json({
    success: true,
    notifications,
    unreadCount,
  });
};

export const markNotificationRead = async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: "Notification not found.",
    });
  }

  res.json({ success: true, notification });
};

export const markAllNotificationsRead = async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { isRead: true }
  );

  res.json({
    success: true,
    message: "All notifications marked as read.",
  });
};
