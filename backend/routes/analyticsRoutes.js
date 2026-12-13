import express from "express";
import {
  getOverview,
  getCategoryAnalytics,
  getWardAnalytics,
  getDepartmentAnalytics,
  getTrends,
  getInsights,
} from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/overview", getOverview);
router.get("/categories", getCategoryAnalytics);
router.get("/wards", getWardAnalytics);
router.get("/departments", getDepartmentAnalytics);
router.get("/trends", getTrends);
router.get("/insights", getInsights);

export default router;
