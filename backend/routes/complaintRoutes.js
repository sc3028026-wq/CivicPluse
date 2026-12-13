import express from "express";
import {
  createComplaint,
  getPublicHomeData,
  getComplaints,
  getComplaintById,
  trackComplaint,
  assignComplaint,
  updateComplaintStatus,
  submitFeedback,
} from "../controllers/complaintController.js";
import { protect, authorize, optionalAuth } from "../middleware/authMiddleware.js";
import { uploadImage } from "../config/upload.js";

const router = express.Router();

router.get("/public/recent", getPublicHomeData);
router.get("/track/:complaintId", optionalAuth, trackComplaint);

router.post("/", protect, uploadImage.single("image"), createComplaint);
router.get("/", protect, getComplaints);
router.get("/:id", protect, getComplaintById);
router.put("/:id/assign", protect, authorize("admin"), assignComplaint);
router.put(
  "/:id/status",
  protect,
  authorize("admin", "officer"),
  uploadImage.single("resolutionImage"),
  updateComplaintStatus
);
router.post("/:id/feedback", protect, authorize("citizen"), submitFeedback);

export default router;
