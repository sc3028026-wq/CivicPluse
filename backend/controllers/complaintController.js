import mongoose from "mongoose";
import Complaint, {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from "../models/Complaint.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import Feedback from "../models/Feedback.js";
import { resolveUploadedImageUrl } from "../config/upload.js";

const VALID_TRANSITIONS = {
  Submitted: ["Under Review", "Assigned", "Rejected"],
  "Under Review": ["Assigned", "In Progress", "Rejected"],
  Assigned: ["In Progress", "Resolved", "Rejected"],
  "In Progress": ["Resolved", "Rejected"],
  Resolved: [],
  Rejected: [],
};

const generateUniqueComplaintId = async () => {
  const year = new Date().getFullYear();
  const prefix = `CMP-${year}-`;

  const latest = await Complaint.findOne({
    complaintId: { $regex: `^${prefix}` },
  })
    .sort({ complaintId: -1 })
    .select("complaintId")
    .lean();

  let nextNumber = 1;
  if (latest?.complaintId) {
    const parts = latest.complaintId.split("-");
    const parsed = parseInt(parts[2], 10);
    if (!Number.isNaN(parsed)) {
      nextNumber = parsed + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
};

const notifyUsers = async (userIds, complaint, message) => {
  const uniqueIds = [...new Set(userIds.filter(Boolean).map(String))];
  if (uniqueIds.length === 0) return;

  await Notification.insertMany(
    uniqueIds.map((userId) => ({
      user: userId,
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      message,
    }))
  );
};

export const createComplaint = async (req, res) => {
  const {
    title,
    description,
    category,
    ward,
    location,
    address,
    citizenName,
    contactNumber,
    contactEmail,
    priority,
  } = req.body;

  if (
    !title ||
    !description ||
    !category ||
    !ward ||
    !location ||
    !address ||
    !citizenName ||
    !contactNumber
  ) {
    return res.status(400).json({
      success: false,
      message: "Please fill in all required complaint fields.",
    });
  }

  if (!COMPLAINT_CATEGORIES.includes(category)) {
    return res.status(400).json({
      success: false,
      message: "Invalid complaint category selected.",
    });
  }

  const safePriority = COMPLAINT_PRIORITIES.includes(priority)
    ? priority
    : "Medium";

  const imageUrl = req.file ? await resolveUploadedImageUrl(req.file) : "";

  let complaint = null;
  let attempts = 0;
  while (!complaint && attempts < 5) {
    attempts += 1;
    const complaintId = await generateUniqueComplaintId();
    try {
      complaint = await Complaint.create({
        complaintId,
        title: title.trim(),
        description: description.trim(),
        category,
        image: imageUrl,
        citizen: req.user._id,
        citizenName: citizenName.trim(),
        contactNumber: contactNumber.trim(),
        contactEmail: (contactEmail || req.user.email || "").trim().toLowerCase(),
        ward: ward.trim(),
        location: location.trim(),
        address: address.trim(),
        priority: safePriority,
        status: "Submitted",
        statusHistory: [
          {
            status: "Submitted",
            remark: "Complaint registered by citizen via civic portal.",
            updatedBy: req.user._id,
            updatedByName: req.user.name,
            updatedByRole: req.user.role,
            timestamp: new Date(),
          },
        ],
      });
    } catch (err) {
      if (err.code === 11000 && attempts < 5) {
        continue;
      }
      throw err;
    }
  }

  const admins = await User.find({ role: "admin" }).select("_id").lean();
  await notifyUsers(
    admins.map((a) => a._id),
    complaint,
    `New complaint ${complaint.complaintId} (${complaint.category}) reported in ${complaint.ward}.`
  );

  const populated = await Complaint.findById(complaint._id)
    .populate("citizen", "name email")
    .populate("department", "name departmentCode")
    .populate("assignedOfficer", "name email");

  res.status(201).json({
    success: true,
    message: "Complaint submitted successfully.",
    complaint: populated,
  });
};

export const getPublicHomeData = async (_req, res) => {
  const [total, resolved, inProgress, pending, recentRaw, departments] =
    await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: "Resolved" }),
      Complaint.countDocuments({ status: "In Progress" }),
      Complaint.countDocuments({
        status: { $in: ["Submitted", "Under Review", "Assigned"] },
      }),
      Complaint.find({ status: { $ne: "Rejected" } })
        .sort({ createdAt: -1 })
        .limit(6)
        .select(
          "complaintId title category ward location status priority department createdAt resolvedAt"
        )
        .populate("department", "name departmentCode")
        .lean(),
      Department.find()
        .select("name description departmentCode contact categories")
        .sort({ name: 1 })
        .lean(),
    ]);

  const categoryCounts = await Complaint.aggregate([
    { $group: { _id: "$category", count: { $sum: 1 } } },
  ]);

  const categoryMap = {};
  for (const item of categoryCounts) {
    categoryMap[item._id] = item.count;
  }

  res.json({
    success: true,
    stats: {
      total,
      resolved,
      inProgress,
      pending,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
    },
    categoryCounts: categoryMap,
    recentComplaints: recentRaw,
    departments,
  });
};

export const getComplaints = async (req, res) => {
  const { status, category, ward, priority, search, department } = req.query;
  const query = {};

  if (req.user.role === "citizen") {
    query.citizen = req.user._id;
  } else if (req.user.role === "officer") {
    if (req.user.department?._id) {
      query.$or = [
        { department: req.user.department._id },
        { assignedOfficer: req.user._id },
      ];
    } else {
      query.assignedOfficer = req.user._id;
    }
  } else if (req.user.role === "admin" && department) {
    query.department = department;
  }

  if (status && COMPLAINT_STATUSES.includes(status)) query.status = status;
  if (category && COMPLAINT_CATEGORIES.includes(category))
    query.category = category;
  if (ward) query.ward = ward;
  if (priority && COMPLAINT_PRIORITIES.includes(priority))
    query.priority = priority;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    const searchCondition = [
      { complaintId: regex },
      { title: regex },
      { location: regex },
      { ward: regex },
      { citizenName: regex },
    ];
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchCondition }];
      delete query.$or;
    } else {
      query.$or = searchCondition;
    }
  }

  const complaints = await Complaint.find(query)
    .sort({ createdAt: -1 })
    .populate("citizen", "name email phone")
    .populate("department", "name departmentCode contact")
    .populate("assignedOfficer", "name email phone");

  res.json({
    success: true,
    count: complaints.length,
    complaints,
  });
};

export const getComplaintById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid complaint ID format.",
    });
  }

  const complaint = await Complaint.findById(id)
    .populate("citizen", "name email phone address")
    .populate("department", "name departmentCode contact")
    .populate("assignedOfficer", "name email phone");

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: "Complaint not found.",
    });
  }

  const isOwner =
    complaint.citizen &&
    complaint.citizen._id.toString() === req.user._id.toString();
  const isOfficerForDept =
    req.user.role === "officer" &&
    ((complaint.department &&
      req.user.department?._id &&
      complaint.department._id.toString() ===
        req.user.department._id.toString()) ||
      (complaint.assignedOfficer &&
        complaint.assignedOfficer._id.toString() === req.user._id.toString()));

  if (req.user.role !== "admin" && !isOwner && !isOfficerForDept) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view this complaint record.",
    });
  }

  res.json({
    success: true,
    complaint,
  });
};

export const trackComplaint = async (req, res) => {
  const code = (req.params.complaintId || "").trim().toUpperCase();
  if (!code) {
    return res.status(400).json({
      success: false,
      message: "Please provide a complaint reference number.",
    });
  }

  const complaint = await Complaint.findOne({ complaintId: code })
    .populate("department", "name departmentCode contact")
    .populate("assignedOfficer", "name")
    .lean();

  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: `No complaint found with reference number ${code}.`,
    });
  }

  const isAuthorizedFullView =
    req.user &&
    (req.user.role === "admin" ||
      (req.user.role === "citizen" &&
        complaint.citizen?.toString() === req.user._id.toString()) ||
      (req.user.role === "officer" &&
        ((complaint.department &&
          req.user.department?._id &&
          complaint.department._id.toString() ===
            req.user.department._id.toString()) ||
          complaint.assignedOfficer?._id?.toString() ===
            req.user._id.toString())));

  const responsePayload = {
    _id: complaint._id,
    complaintId: complaint.complaintId,
    title: complaint.title,
    description: complaint.description,
    category: complaint.category,
    ward: complaint.ward,
    location: complaint.location,
    priority: complaint.priority,
    status: complaint.status,
    department: complaint.department,
    assignedOfficer: complaint.assignedOfficer
      ? { _id: complaint.assignedOfficer._id, name: complaint.assignedOfficer.name }
      : null,
    officerRemarks: complaint.officerRemarks,
    resolutionNotes: complaint.resolutionNotes,
    image: complaint.image,
    resolutionImage: complaint.resolutionImage,
    statusHistory: complaint.statusHistory,
    feedback: complaint.feedback,
    createdAt: complaint.createdAt,
    updatedAt: complaint.updatedAt,
    resolvedAt: complaint.resolvedAt,
    isOwner:
      Boolean(req.user) &&
      complaint.citizen?.toString() === req.user._id.toString(),
  };

  if (isAuthorizedFullView) {
    responsePayload.citizenName = complaint.citizenName;
    responsePayload.contactNumber = complaint.contactNumber;
    responsePayload.contactEmail = complaint.contactEmail;
    responsePayload.address = complaint.address;
  }

  res.json({
    success: true,
    complaint: responsePayload,
  });
};

export const assignComplaint = async (req, res) => {
  const { id } = req.params;
  const { departmentId, officerId, priority, remark } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid complaint ID." });
  }

  if (!departmentId || !mongoose.Types.ObjectId.isValid(departmentId)) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid municipal department.",
    });
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint not found." });
  }

  if (["Resolved", "Rejected"].includes(complaint.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot reassign a complaint that is already ${complaint.status}.`,
    });
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    return res.status(404).json({ success: false, message: "Department not found." });
  }

  let assignedOfficer = null;
  if (officerId) {
    if (!mongoose.Types.ObjectId.isValid(officerId)) {
      return res.status(400).json({ success: false, message: "Invalid officer ID." });
    }
    assignedOfficer = await User.findOne({ _id: officerId, role: "officer" });
    if (!assignedOfficer) {
      return res.status(404).json({
        success: false,
        message: "Selected department officer not found.",
      });
    }
  } else if (department.officer) {
    assignedOfficer = await User.findById(department.officer);
  }

  complaint.department = department._id;
  complaint.assignedOfficer = assignedOfficer ? assignedOfficer._id : null;
  if (priority && COMPLAINT_PRIORITIES.includes(priority)) {
    complaint.priority = priority;
  }
  if (remark && remark.trim()) {
    complaint.officerRemarks = remark.trim();
  }

  const targetStatus =
    complaint.status === "In Progress" ? "In Progress" : "Assigned";
  complaint.status = targetStatus;
  complaint.statusHistory.push({
    status: targetStatus,
    remark:
      remark?.trim() ||
      `Assigned to ${department.name}${
        assignedOfficer ? ` (Officer: ${assignedOfficer.name})` : ""
      }.`,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  const recipients = [complaint.citizen];
  if (assignedOfficer) recipients.push(assignedOfficer._id);
  await notifyUsers(
    recipients,
    complaint,
    `Complaint ${complaint.complaintId} has been assigned to ${department.name}.`
  );

  const updated = await Complaint.findById(complaint._id)
    .populate("citizen", "name email phone")
    .populate("department", "name departmentCode contact")
    .populate("assignedOfficer", "name email phone");

  res.json({
    success: true,
    message: "Complaint assigned successfully.",
    complaint: updated,
  });
};

export const updateComplaintStatus = async (req, res) => {
  const { id } = req.params;
  const { status, officerRemarks, resolutionNotes, priority } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid complaint ID." });
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint not found." });
  }

  if (req.user.role === "officer") {
    const userDeptId = req.user.department?._id?.toString();
    const complaintDeptId = complaint.department?.toString();
    const isAssignedOfficer =
      complaint.assignedOfficer?.toString() === req.user._id.toString();

    if ((!userDeptId || userDeptId !== complaintDeptId) && !isAssignedOfficer) {
      return res.status(403).json({
        success: false,
        message: "Officers can only update complaints assigned to their department.",
      });
    }
  }

  if (status) {
    if (!COMPLAINT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid complaint status value.",
      });
    }

    if (status !== complaint.status) {
      const allowedNext = VALID_TRANSITIONS[complaint.status] || [];
      if (!allowedNext.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from "${complaint.status}" to "${status}".`,
        });
      }

      if (
        status === "Rejected" &&
        !officerRemarks?.trim() &&
        !resolutionNotes?.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a reason when rejecting a complaint.",
        });
      }

      complaint.status = status;
      if (status === "Resolved") {
        complaint.resolvedAt = new Date();
      }
    }
  }

  if (officerRemarks !== undefined && officerRemarks.trim()) {
    complaint.officerRemarks = officerRemarks.trim();
  }
  if (resolutionNotes !== undefined && resolutionNotes.trim()) {
    complaint.resolutionNotes = resolutionNotes.trim();
  }
  if (priority && COMPLAINT_PRIORITIES.includes(priority)) {
    complaint.priority = priority;
  }

  if (req.file) {
    complaint.resolutionImage = await resolveUploadedImageUrl(req.file);
  }

  complaint.statusHistory.push({
    status: complaint.status,
    remark:
      resolutionNotes?.trim() ||
      officerRemarks?.trim() ||
      `Status updated to ${complaint.status}.`,
    updatedBy: req.user._id,
    updatedByName: req.user.name,
    updatedByRole: req.user.role,
    timestamp: new Date(),
  });

  await complaint.save();

  await notifyUsers(
    [complaint.citizen],
    complaint,
    `Update on ${complaint.complaintId}: Status is now "${complaint.status}".`
  );

  const updated = await Complaint.findById(complaint._id)
    .populate("citizen", "name email phone")
    .populate("department", "name departmentCode contact")
    .populate("assignedOfficer", "name email phone");

  res.json({
    success: true,
    message: "Complaint updated successfully.",
    complaint: updated,
  });
};

export const submitFeedback = async (req, res) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "Invalid complaint ID." });
  }

  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({
      success: false,
      message: "Please provide a rating between 1 and 5.",
    });
  }

  const complaint = await Complaint.findById(id);
  if (!complaint) {
    return res.status(404).json({ success: false, message: "Complaint not found." });
  }

  if (complaint.citizen.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only submit feedback for your own complaints.",
    });
  }

  if (complaint.status !== "Resolved") {
    return res.status(400).json({
      success: false,
      message: "Feedback can only be submitted after a complaint is resolved.",
    });
  }

  complaint.feedback = {
    rating: numericRating,
    comment: comment ? comment.trim() : "",
    submittedAt: new Date(),
  };

  await complaint.save();

  await Feedback.findOneAndUpdate(
    { complaint: complaint._id },
    {
      complaint: complaint._id,
      complaintCode: complaint.complaintId,
      citizen: req.user._id,
      rating: numericRating,
      comment: comment ? comment.trim() : "",
    },
    { upsert: true, new: true }
  );

  res.json({
    success: true,
    message: "Thank you for your feedback!",
    complaint,
  });
};
