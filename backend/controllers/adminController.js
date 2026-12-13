import Complaint from "../models/Complaint.js";
import Department from "../models/Department.js";
import User from "../models/User.js";

export const getDashboard = async (req, res) => {
  const baseFilter = {};
  if (req.user.role === "officer") {
    if (req.user.department?._id) {
      baseFilter.$or = [
        { department: req.user.department._id },
        { assignedOfficer: req.user._id },
      ];
    } else {
      baseFilter.assignedOfficer = req.user._id;
    }
  }

  const [
    total,
    submitted,
    underReview,
    assigned,
    inProgress,
    resolved,
    rejected,
    priorityStats,
    departmentWorkload,
  ] = await Promise.all([
    Complaint.countDocuments(baseFilter),
    Complaint.countDocuments({ ...baseFilter, status: "Submitted" }),
    Complaint.countDocuments({ ...baseFilter, status: "Under Review" }),
    Complaint.countDocuments({ ...baseFilter, status: "Assigned" }),
    Complaint.countDocuments({ ...baseFilter, status: "In Progress" }),
    Complaint.countDocuments({ ...baseFilter, status: "Resolved" }),
    Complaint.countDocuments({ ...baseFilter, status: "Rejected" }),
    Complaint.aggregate([
      { $match: baseFilter },
      { $group: { _id: "$priority", count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: { ...baseFilter, department: { $ne: null } } },
      {
        $group: {
          _id: "$department",
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] },
          },
          pending: {
            $sum: {
              $cond: [
                { $in: ["$status", ["Submitted", "Under Review", "Assigned", "In Progress"]] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "departments",
          localField: "_id",
          foreignField: "_id",
          as: "departmentInfo",
        },
      },
      { $unwind: "$departmentInfo" },
      {
        $project: {
          _id: 1,
          name: "$departmentInfo.name",
          departmentCode: "$departmentInfo.departmentCode",
          total: 1,
          resolved: 1,
          pending: 1,
        },
      },
      { $sort: { total: -1 } },
    ]),
  ]);

  const priorityMap = { Low: 0, Medium: 0, High: 0, Urgent: 0 };
  for (const item of priorityStats) {
    priorityMap[item._id] = item.count;
  }

  res.json({
    success: true,
    summary: {
      total,
      pending: submitted + underReview + assigned,
      submitted,
      underReview,
      assigned,
      inProgress,
      resolved,
      rejected,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
    },
    prioritySummary: priorityMap,
    departmentWorkload,
  });
};

export const getUsers = async (req, res) => {
  const { role } = req.query;
  const filter = {};
  if (role && ["citizen", "officer", "admin"].includes(role)) {
    filter.role = role;
  }

  const users = await User.find(filter)
    .select("-password")
    .populate("department", "name departmentCode")
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    count: users.length,
    users,
  });
};

export const getAdminComplaints = async (req, res) => {
  const { status, category, ward, priority, department, search } = req.query;
  const query = {};

  if (req.user.role === "officer") {
    if (req.user.department?._id) {
      query.$or = [
        { department: req.user.department._id },
        { assignedOfficer: req.user._id },
      ];
    } else {
      query.assignedOfficer = req.user._id;
    }
  } else if (department) {
    query.department = department;
  }

  if (status) query.status = status;
  if (category) query.category = category;
  if (ward) query.ward = ward;
  if (priority) query.priority = priority;

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), "i");
    const searchCond = [
      { complaintId: regex },
      { title: regex },
      { citizenName: regex },
      { location: regex },
      { ward: regex },
    ];
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: searchCond }];
      delete query.$or;
    } else {
      query.$or = searchCond;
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

export const getDepartments = async (_req, res) => {
  const [departments, officers, counts] = await Promise.all([
    Department.find()
      .populate("officer", "name email phone")
      .sort({ name: 1 })
      .lean(),
    User.find({ role: "officer" })
      .select("name email phone department")
      .lean(),
    Complaint.aggregate([
      { $match: { department: { $ne: null } } },
      {
        $group: {
          _id: "$department",
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] },
          },
          pending: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$status",
                    ["Submitted", "Under Review", "Assigned", "In Progress"],
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id.toString(), c]));
  const enriched = departments.map((dept) => {
    const stat = countMap.get(dept._id.toString()) || {
      total: 0,
      resolved: 0,
      pending: 0,
    };
    const deptOfficers = officers.filter(
      (o) => o.department?.toString() === dept._id.toString()
    );
    return {
      ...dept,
      officers: deptOfficers,
      stats: {
        total: stat.total,
        resolved: stat.resolved,
        pending: stat.pending,
      },
    };
  });

  res.json({
    success: true,
    departments: enriched,
  });
};
