import Complaint, { COMPLAINT_CATEGORIES } from "../models/Complaint.js";
import Department from "../models/Department.js";

const CATEGORY_KEYWORD_RULES = [
  {
    category: "Road Damage",
    keywords: [
      "pothole",
      "road",
      "asphalt",
      "crack",
      "footpath",
      "pavement",
      "divider",
      "speed breaker",
      "highway",
      "street surface",
    ],
    reason:
      "Matches surface infrastructure terms (potholes, road cracks, pavement, divider).",
  },
  {
    category: "Garbage Collection",
    keywords: [
      "garbage",
      "trash",
      "waste",
      "dustbin",
      "dump",
      "litter",
      "bin",
      "collection van",
      "solid waste",
      "smell",
    ],
    reason:
      "Matches solid waste and collection terms (garbage, dustbin, dumping, waste).",
  },
  {
    category: "Water Supply",
    keywords: [
      "water",
      "pipe",
      "pipeline",
      "leak",
      "tap",
      "supply",
      "contamination",
      "pressure",
      "drinking",
      "borewell",
    ],
    reason:
      "Matches municipal water supply terms (pipeline leak, water pressure, contamination).",
  },
  {
    category: "Drainage Problems",
    keywords: [
      "drain",
      "drainage",
      "sewer",
      "manhole",
      "waterlogging",
      "flood",
      "clog",
      "gutter",
      "overflow",
      "stormwater",
    ],
    reason:
      "Matches drainage and sewerage terms (clogged drain, manhole, waterlogging, overflow).",
  },
  {
    category: "Street Light Issues",
    keywords: [
      "light",
      "streetlight",
      "street light",
      "lamp",
      "pole",
      "dark",
      "flickering",
      "bulb",
      "led",
      "wiring",
    ],
    reason:
      "Matches public illumination terms (street light, lamp pole, flickering LED, dark street).",
  },
  {
    category: "Public Sanitation",
    keywords: [
      "toilet",
      "sanitation",
      "hygiene",
      "mosquito",
      "fogging",
      "public restroom",
      "stagnant",
      "disinfect",
      "stray",
      "cleanliness",
    ],
    reason:
      "Matches public health & sanitation terms (public toilet, fogging, hygiene, mosquito).",
  },
  {
    category: "Illegal Construction",
    keywords: [
      "illegal",
      "encroachment",
      "unauthorized",
      "construction",
      "footpath blocked",
      "unapproved",
      "building",
      "setback",
      "demolition",
      "hawker",
    ],
    reason:
      "Matches zoning and building compliance terms (encroachment, unauthorized construction).",
  },
];

export const classifyTextByRules = (text = "") => {
  const lower = text.toLowerCase();
  const scores = CATEGORY_KEYWORD_RULES.map((rule) => {
    const matched = rule.keywords.filter((kw) => lower.includes(kw));
    return {
      category: rule.category,
      matchedKeywords: matched,
      score: matched.length,
      reason: rule.reason,
    };
  }).filter((item) => item.score > 0);

  scores.sort((a, b) => b.score - a.score);

  if (scores.length === 0) {
    return {
      suggestedCategory: "Other Civic Issues",
      confidenceLabel: "General Rule Fallback",
      matchedKeywords: [],
      explanation:
        "No specialized infrastructure keywords matched; categorized under general civic issues for manual review.",
    };
  }

  const top = scores[0];
  return {
    suggestedCategory: top.category,
    confidenceLabel:
      top.score >= 2 ? "High Rule Match" : "Moderate Rule Match",
    matchedKeywords: top.matchedKeywords,
    explanation: `${top.reason} Matched terms: ${top.matchedKeywords.join(", ")}.`,
  };
};

export const getOverview = async (_req, res) => {
  const complaints = await Complaint.find()
    .select("status priority createdAt resolvedAt")
    .lean();

  const total = complaints.length;
  const resolvedList = complaints.filter((c) => c.status === "Resolved");
  const rejected = complaints.filter((c) => c.status === "Rejected").length;
  const pending = complaints.filter((c) =>
    ["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)
  ).length;
  const resolved = resolvedList.length;

  let avgResolutionHours = 0;
  const resolutionDurations = resolvedList
    .filter((c) => c.resolvedAt && c.createdAt)
    .map((c) => (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60));

  if (resolutionDurations.length > 0) {
    const sum = resolutionDurations.reduce((acc, h) => acc + h, 0);
    avgResolutionHours = Math.round((sum / resolutionDurations.length) * 10) / 10;
  }

  const priorityDistribution = ["Low", "Medium", "High", "Urgent"].map((p) => ({
    name: p,
    value: complaints.filter((c) => c.priority === p).length,
  }));

  const statusDistribution = [
    "Submitted",
    "Under Review",
    "Assigned",
    "In Progress",
    "Resolved",
    "Rejected",
  ].map((s) => ({
    name: s,
    value: complaints.filter((c) => c.status === s).length,
  }));

  res.json({
    success: true,
    overview: {
      total,
      pending,
      resolved,
      rejected,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      avgResolutionHours,
    },
    priorityDistribution,
    statusDistribution,
  });
};

export const getCategoryAnalytics = async (_req, res) => {
  const raw = await Complaint.aggregate([
    {
      $group: {
        _id: "$category",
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
    { $sort: { total: -1 } },
  ]);

  const totalAll = raw.reduce((sum, item) => sum + item.total, 0);
  const categories = COMPLAINT_CATEGORIES.map((cat) => {
    const found = raw.find((r) => r._id === cat);
    const total = found ? found.total : 0;
    const resolved = found ? found.resolved : 0;
    const pending = found ? found.pending : 0;
    return {
      category: cat,
      total,
      resolved,
      pending,
      sharePercent: totalAll > 0 ? Math.round((total / totalAll) * 100) : 0,
    };
  }).sort((a, b) => b.total - a.total);

  res.json({
    success: true,
    categories,
  });
};

export const getWardAnalytics = async (_req, res) => {
  const complaints = await Complaint.find()
    .select("ward location category status priority createdAt resolvedAt")
    .lean();

  const wardMap = new Map();
  const areaMap = new Map();

  for (const c of complaints) {
    if (!wardMap.has(c.ward)) {
      wardMap.set(c.ward, {
        ward: c.ward,
        total: 0,
        resolved: 0,
        pending: 0,
        categories: {},
      });
    }
    const w = wardMap.get(c.ward);
    w.total += 1;
    if (c.status === "Resolved") w.resolved += 1;
    if (["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)) {
      w.pending += 1;
    }
    w.categories[c.category] = (w.categories[c.category] || 0) + 1;

    const areaKey = `${c.location} (${c.ward})`;
    if (!areaMap.has(areaKey)) {
      areaMap.set(areaKey, {
        area: c.location,
        ward: c.ward,
        total: 0,
        pending: 0,
        categories: {},
      });
    }
    const a = areaMap.get(areaKey);
    a.total += 1;
    if (["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)) {
      a.pending += 1;
    }
    a.categories[c.category] = (a.categories[c.category] || 0) + 1;
  }

  const wards = Array.from(wardMap.values())
    .map((w) => {
      const topCategoryEntry = Object.entries(w.categories).sort(
        (a, b) => b[1] - a[1]
      )[0];
      return {
        ward: w.ward,
        total: w.total,
        resolved: w.resolved,
        pending: w.pending,
        resolutionRate: w.total > 0 ? Math.round((w.resolved / w.total) * 100) : 0,
        topCategory: topCategoryEntry ? topCategoryEntry[0] : "N/A",
        topCategoryCount: topCategoryEntry ? topCategoryEntry[1] : 0,
      };
    })
    .sort((a, b) => a.ward.localeCompare(b.ward));

  const highComplaintZones = Array.from(areaMap.values())
    .map((a) => {
      const topCat = Object.entries(a.categories).sort((x, y) => y[1] - x[1])[0];
      return {
        area: a.area,
        ward: a.ward,
        total: a.total,
        pending: a.pending,
        topIssue: topCat ? topCat[0] : "N/A",
      };
    })
    .sort((a, b) => b.total - a.total);

  res.json({
    success: true,
    wards,
    highComplaintZones,
  });
};

export const getDepartmentAnalytics = async (_req, res) => {
  const [departments, complaints] = await Promise.all([
    Department.find().select("name departmentCode contact").lean(),
    Complaint.find()
      .select("department status createdAt resolvedAt")
      .lean(),
  ]);

  const summary = departments.map((dept) => {
    const deptComplaints = complaints.filter(
      (c) => c.department?.toString() === dept._id.toString()
    );
    const total = deptComplaints.length;
    const resolvedList = deptComplaints.filter((c) => c.status === "Resolved");
    const resolved = resolvedList.length;
    const rejected = deptComplaints.filter((c) => c.status === "Rejected").length;
    const pending = deptComplaints.filter((c) =>
      ["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)
    ).length;

    const durations = resolvedList
      .filter((c) => c.resolvedAt && c.createdAt)
      .map(
        (c) =>
          (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60)
      );
    const avgResolutionHours =
      durations.length > 0
        ? Math.round(
            (durations.reduce((a, b) => a + b, 0) / durations.length) * 10
          ) / 10
        : 0;

    return {
      _id: dept._id,
      name: dept.name,
      shortName: dept.name.replace(" Department", ""),
      departmentCode: dept.departmentCode,
      totalAssigned: total,
      pending,
      resolved,
      rejected,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      avgResolutionHours,
    };
  });

  summary.sort((a, b) => b.totalAssigned - a.totalAssigned);

  res.json({
    success: true,
    departments: summary,
  });
};

export const getTrends = async (_req, res) => {
  const complaints = await Complaint.find()
    .select("createdAt status category")
    .sort({ createdAt: 1 })
    .lean();

  const monthMap = new Map();
  const monthFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  });

  for (const c of complaints) {
    const date = new Date(c.createdAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    if (!monthMap.has(key)) {
      monthMap.set(key, {
        key,
        month: monthFormatter.format(date),
        reported: 0,
        resolved: 0,
        pending: 0,
      });
    }
    const bucket = monthMap.get(key);
    bucket.reported += 1;
    if (c.status === "Resolved") {
      bucket.resolved += 1;
    } else if (c.status !== "Rejected") {
      bucket.pending += 1;
    }
  }

  const monthlyTrends = Array.from(monthMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  res.json({
    success: true,
    monthlyTrends,
  });
};

export const getInsights = async (req, res) => {
  const { description } = req.query;

  if (description && description.trim()) {
    return res.json({
      success: true,
      suggestion: classifyTextByRules(description.trim()),
    });
  }

  const [complaints, departments] = await Promise.all([
    Complaint.find()
      .select("title description category ward location status priority department createdAt")
      .lean(),
    Department.find().select("name").lean(),
  ]);

  const deptNameMap = new Map(
    departments.map((d) => [d._id.toString(), d.name])
  );

  const insights = [];
  const total = complaints.length;

  if (total === 0) {
    return res.json({
      success: true,
      intelligenceMessages: [
        {
          id: "empty",
          severity: "info",
          title: "Awaiting Complaint Records",
          message:
            "No complaints are stored in the database yet. Once citizens register issues, rule-based civic patterns will appear here.",
          ruleBasis: "Record count check (0 records)",
        },
      ],
      suggestedCategories: [],
      methodologyNote:
        "All insights are computed transparently using deterministic rules over live MongoDB complaint records. No external AI APIs are used, and no complaints are automatically assigned, rejected, or resolved.",
    });
  }

  // 1. Most frequent category rule
  const catCounts = {};
  const wardCatCounts = {};
  const multiWardCat = {};
  const deptLoad = {};
  let pendingCount = 0;

  for (const c of complaints) {
    catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    if (!multiWardCat[c.category]) multiWardCat[c.category] = new Set();
    multiWardCat[c.category].add(c.ward);

    const wcKey = `${c.category}__${c.ward}`;
    wardCatCounts[wcKey] = (wardCatCounts[wcKey] || 0) + 1;

    if (["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)) {
      pendingCount += 1;
      if (c.department) {
        const dName = deptNameMap.get(c.department.toString()) || "Assigned Department";
        deptLoad[dName] = (deptLoad[dName] || 0) + 1;
      }
    }
  }

  const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
  if (sortedCats.length > 0) {
    const [topCat, topCount] = sortedCats[0];
    const pct = Math.round((topCount / total) * 100);
    insights.push({
      id: "top-category",
      severity: "warning",
      title: "Highest Recurring Civic Category",
      message: `${topCat} is the most frequently reported issue (${topCount} complaints, ${pct}% of total reports).`,
      ruleBasis: "Category frequency threshold over all stored complaints",
    });
  }

  // 2. Ward + Category hotspot rule
  const sortedWardCat = Object.entries(wardCatCounts).sort((a, b) => b[1] - a[1]);
  if (sortedWardCat.length > 0) {
    const [wcKey, count] = sortedWardCat[0];
    const [cat, ward] = wcKey.split("__");
    insights.push({
      id: "ward-hotspot",
      severity: count >= 2 ? "danger" : "info",
      title: `Hotspot Alert in ${ward}`,
      message: `${cat} complaints are concentrated in ${ward} (${count} reported issues requiring localized inspection).`,
      ruleBasis: "Ward × Category concentration rule",
    });
  }

  // 3. Multi-ward spread rule (e.g., Drainage or Water Supply across >= 2 wards)
  const spreadCats = Object.entries(multiWardCat)
    .map(([cat, set]) => ({ cat, wardCount: set.size, total: catCounts[cat] }))
    .sort((a, b) => b.wardCount - a.wardCount);

  if (spreadCats.length > 0 && spreadCats[0].wardCount >= 2) {
    const target = spreadCats.find((s) => s.cat !== sortedCats[0]?.[0]) || spreadCats[0];
    insights.push({
      id: "multi-ward-spread",
      severity: "warning",
      title: "Cross-Ward Infrastructure Pattern",
      message: `${target.cat} issues require attention across ${target.wardCount} wards (${target.total} total reports).`,
      ruleBasis: "Distinct ward spread count >= 2",
    });
  }

  // 4. Highest department pending workload rule
  const sortedDeptLoad = Object.entries(deptLoad).sort((a, b) => b[1] - a[1]);
  if (sortedDeptLoad.length > 0) {
    const [deptName, loadCount] = sortedDeptLoad[0];
    insights.push({
      id: "dept-workload",
      severity: "info",
      title: "Peak Department Pending Workload",
      message: `Department workload is currently highest in ${deptName} with ${loadCount} active pending complaints.`,
      ruleBasis: "Active pending complaint count per department",
    });
  }

  // 5. Urgent/High priority pending alert
  const urgentPending = complaints.filter(
    (c) =>
      ["Urgent", "High"].includes(c.priority) &&
      ["Submitted", "Under Review", "Assigned", "In Progress"].includes(c.status)
  ).length;

  insights.push({
    id: "priority-backlog",
    severity: urgentPending > 0 ? "danger" : "success",
    title: "Priority & Resolution Posture",
    message:
      urgentPending > 0
        ? `${urgentPending} High/Urgent priority complaints remain open out of ${pendingCount} total pending issues.`
        : `No High or Urgent priority complaints are currently pending (${pendingCount} standard pending issues).`,
    ruleBasis: "Open High/Urgent priority count",
  });

  // Suggested Complaint Categories based on descriptions & recurring patterns
  const suggestedCategories = sortedCats.slice(0, 5).map(([cat, count]) => {
    const matchingComplaints = complaints.filter((c) => c.category === cat);
    const rule = CATEGORY_KEYWORD_RULES.find((r) => r.category === cat);
    const detectedTerms = new Set();

    for (const c of matchingComplaints) {
      const text = `${c.title} ${c.description}`.toLowerCase();
      if (rule) {
        for (const kw of rule.keywords) {
          if (text.includes(kw)) detectedTerms.add(kw);
        }
      }
    }

    const wardCount = multiWardCat[cat]?.size || 0;
    const termList = Array.from(detectedTerms).slice(0, 5);

    return {
      category: cat,
      frequency: count,
      sharePercent: Math.round((count / total) * 100),
      affectedWards: wardCount,
      detectedKeywords: termList,
      whySuggested:
        termList.length > 0
          ? `Recurring in ${wardCount} ward(s) with frequent description terms such as "${termList.join('", "')}".`
          : `Reported ${count} times across ${wardCount} ward(s), indicating a recurring municipal service category.`,
    };
  });

  res.json({
    success: true,
    intelligenceMessages: insights,
    suggestedCategories,
    methodologyNote:
      "All insights are computed transparently using deterministic rules over live MongoDB complaint records. No external AI APIs are used, and no complaints are automatically assigned, rejected, or resolved.",
  });
};
