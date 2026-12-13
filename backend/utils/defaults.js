import Department from "../models/Department.js";
import User from "../models/User.js";

export const DEFAULT_DEPARTMENTS = [
  {
    name: "Road & Infrastructure Department",
    departmentCode: "DEPT-ROAD",
    description:
      "Handles road repairs, pothole patching, footpaths, dividers, and municipal civil works.",
    contact: "+91-11-2301-4101",
    categories: ["Road Damage", "Illegal Construction"],
  },
  {
    name: "Sanitation Department",
    departmentCode: "DEPT-SAN",
    description:
      "Manages door-to-door garbage collection, waste transfer stations, street sweeping, and bin maintenance.",
    contact: "+91-11-2301-4102",
    categories: ["Garbage Collection"],
  },
  {
    name: "Water Supply Department",
    departmentCode: "DEPT-WTR",
    description:
      "Oversees drinking water pipelines, pressure maintenance, leakage repair, and water quality testing.",
    contact: "+91-11-2301-4103",
    categories: ["Water Supply"],
  },
  {
    name: "Drainage Department",
    departmentCode: "DEPT-DRN",
    description:
      "Maintains stormwater drains, sewer lines, manhole covers, desilting, and waterlogging prevention.",
    contact: "+91-11-2301-4104",
    categories: ["Drainage Problems"],
  },
  {
    name: "Street Lighting Department",
    departmentCode: "DEPT-LGT",
    description:
      "Installs and maintains LED street lights, high-mast poles, timers, and electrical junction boxes.",
    contact: "+91-11-2301-4105",
    categories: ["Street Light Issues"],
  },
  {
    name: "Public Health Department",
    departmentCode: "DEPT-HLT",
    description:
      "Handles public toilet sanitation, vector control, mosquito fogging, and civic hygiene drives.",
    contact: "+91-11-2301-4106",
    categories: ["Public Sanitation", "Other Civic Issues"],
  },
];

export const ensureDefaultSetup = async () => {
  for (const deptData of DEFAULT_DEPARTMENTS) {
    await Department.findOneAndUpdate(
      { departmentCode: deptData.departmentCode },
      { $setOnInsert: deptData },
      { upsert: true, new: true }
    );
  }

  // Optional secure admin bootstrap from environment variables if configured
  const envAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envAdminPassword = process.env.ADMIN_PASSWORD?.trim();
  const envAdminName =
    process.env.ADMIN_NAME?.trim() || "Municipal Commissioner Admin";

  if (envAdminEmail && envAdminPassword) {
    const existing = await User.findOne({ email: envAdminEmail });
    if (!existing) {
      await User.create({
        name: envAdminName,
        email: envAdminEmail,
        phone: "9800000001",
        password: envAdminPassword,
        role: "admin",
        address: "Municipal Corporation Headquarters, Civil Lines",
      });
      console.log(`Default admin initialized for ${envAdminEmail}`);
    }
  }
};
