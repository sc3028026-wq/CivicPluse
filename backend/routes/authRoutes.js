import express from "express";
import {
  register,
  login,
  getMe,
  updateProfile,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);
router.get("/notifications", protect, getNotifications);
router.put("/notifications/read-all", protect, markAllNotificationsRead);
router.put("/notifications/:id/read", protect, markNotificationRead);

export default router;
