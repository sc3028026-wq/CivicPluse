import express from "express";
import {
  getDashboard,
  getUsers,
  getAdminComplaints,
  getDepartments,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/dashboard", protect, authorize("admin", "officer"), getDashboard);
router.get("/users", protect, authorize("admin"), getUsers);
router.get("/complaints", protect, authorize("admin", "officer"), getAdminComplaints);
router.get("/departments", protect, authorize("admin", "officer"), getDepartments);

export default router;
