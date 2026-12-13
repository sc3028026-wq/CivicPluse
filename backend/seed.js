import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { ensureDefaultSetup } from "./utils/defaults.js";
import User from "./models/User.js";
import Department from "./models/Department.js";
import Complaint from "./models/Complaint.js";
import Notification from "./models/Notification.js";
import Feedback from "./models/Feedback.js";

dotenv.config();

const daysAgo = (days, hours = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hours, 15, 0, 0);
  return d;
};

const getOrCreateUser = async (userData) => {
  const existing = await User.findOne({ email: userData.email.toLowerCase() });
  if (existing) {
    return existing;
  }
  return User.create(userData);
};

const runSeed = async () => {
  try {
    await connectDB();
    await ensureDefaultSetup();

    const departments = await Department.find().lean();
    const deptByCode = Object.fromEntries(
      departments.map((d) => [d.departmentCode, d])
    );

    // 1. Seed Administrator (never overwrites existing user)
    const admin = await getOrCreateUser({
      name: "Arvind Deshmukh (Municipal Commissioner)",
      email: "admin@municipal.gov.in",
      phone: "9811001001",
      password: process.env.SEED_ADMIN_PASSWORD || "Admin@123",
      role: "admin",
      address: "Municipal Corporation Bhavan, Civil Lines",
    });

    // 2. Seed Department Officers
    const officerDefs = [
      {
        name: "Er. Vikram Rathore",
        email: "road.officer@municipal.gov.in",
        phone: "9811002001",
        role: "officer",
        deptCode: "DEPT-ROAD",
        address: "PWD Annex, Civil Lines",
      },
      {
        name: "Suresh Nair",
        email: "sanitation.officer@municipal.gov.in",
        phone: "9811002002",
        role: "officer",
        deptCode: "DEPT-SAN",
        address: "Sanitation Zonal Office, Main Market",
      },
      {
        name: "Er. Meenakshi Iyer",
        email: "water.officer@municipal.gov.in",
        phone: "9811002003",
        role: "officer",
        deptCode: "DEPT-WTR",
        address: "Jal Board Division, Shastri Nagar",
      },
      {
        name: "Harish Kulkarni",
        email: "drainage.officer@municipal.gov.in",
        phone: "9811002004",
        role: "officer",
        deptCode: "DEPT-DRN",
        address: "Stormwater & Sewerage Unit, Bus Stand Area",
      },
      {
        name: "Deepak Tiwari",
        email: "lighting.officer@municipal.gov.in",
        phone: "9811002005",
        role: "officer",
        deptCode: "DEPT-LGT",
        address: "Municipal Electrical Wing, Railway Station Road",
      },
      {
        name: "Dr. Kavita Joshi",
        email: "health.officer@municipal.gov.in",
        phone: "9811002006",
        role: "officer",
        deptCode: "DEPT-HLT",
        address: "Public Health Dispensary, Gandhi Nagar",
      },
    ];

    const officersByDeptCode = {};
    for (const def of officerDefs) {
      const dept = deptByCode[def.deptCode];
      const officer = await getOrCreateUser({
        name: def.name,
        email: def.email,
        phone: def.phone,
        password: process.env.SEED_OFFICER_PASSWORD || "Officer@123",
        role: "officer",
        address: def.address,
        department: dept?._id || null,
      });
      officersByDeptCode[def.deptCode] = officer;

      if (dept && !dept.officer) {
        await Department.findByIdAndUpdate(dept._id, { officer: officer._id });
      }
    }

    // 3. Seed Citizens
    const citizenDefs = [
      {
        name: "Santosh Kumar Kurmi",
        email: "santosh.kurmi@example.com",
        phone: "9826011223",
        address: "House 42, Sector B, Gandhi Nagar",
      },
      {
        name: "Priya Sharma",
        email: "priya.sharma@example.com",
        phone: "9826022334",
        address: "18/4, Near Central Park, Civil Lines",
      },
      {
        name: "Rajesh Verma",
        email: "rajesh.verma@example.com",
        phone: "9826033445",
        address: "Shop 12, Main Market Road",
      },
      {
        name: "Anita Patel",
        email: "anita.patel@example.com",
        phone: "9826044556",
        address: "Plot 9, Shastri Nagar Extension",
      },
    ];

    const citizens = [];
    for (const cDef of citizenDefs) {
      const citizen = await getOrCreateUser({
        ...cDef,
        password: process.env.SEED_CITIZEN_PASSWORD || "Citizen@123",
        role: "citizen",
      });
      citizens.push(citizen);
    }

    // 4. Seed 24 Realistic Indian Municipal Complaints across 5 months
    const sampleComplaints = [
      {
        complaintId: "CMP-2026-0001",
        title: "Deep potholes near Main Market Chowk causing traffic snarls",
        description:
          "Multiple deep potholes have formed on the main asphalt stretch opposite Main Market Chowk, causing two-wheeler skids and heavy congestion during peak hours.",
        category: "Road Damage",
        ward: "Ward 01",
        location: "Main Market",
        address: "Opposite State Bank Branch, Main Market Road, Ward 01",
        priority: "High",
        status: "Resolved",
        deptCode: "DEPT-ROAD",
        citizenIdx: 0,
        createdDaysAgo: 135,
        resolvedDaysAgo: 129,
        officerRemarks: "Bitumen hot-mix repair team dispatched.",
        resolutionNotes:
          "Road surface patched, compacted with roller, and lane markings restored.",
        rating: 5,
        feedbackComment: "Prompt patching work completed within a week.",
      },
      {
        complaintId: "CMP-2026-0002",
        title: "Overflowing garbage bin outside Railway Station East Gate",
        description:
          "The community dustbin near Railway Station Road East Gate has not been cleared for three days, leading to foul smell and stray cattle gathering around solid waste.",
        category: "Garbage Collection",
        ward: "Ward 04",
        location: "Railway Station Road",
        address: "East Gate Taxi Stand, Railway Station Road, Ward 04",
        priority: "Urgent",
        status: "Resolved",
        deptCode: "DEPT-SAN",
        citizenIdx: 2,
        createdDaysAgo: 118,
        resolvedDaysAgo: 115,
        officerRemarks: "Assigned morning tipper van route 4B.",
        resolutionNotes:
          "Accumulated waste cleared, bin disinfected, and daily morning pickup restored.",
        rating: 4,
        feedbackComment: "Area is clean now; please keep daily pickup regular.",
      },
      {
        complaintId: "CMP-2026-0003",
        title: "Clogged stormwater drain causing waterlogging in Gandhi Nagar",
        description:
          "Heavy silt and plastic waste have blocked the roadside stormwater drain in Gandhi Nagar Lane 3, leading to ankle-deep waterlogging even after light showers.",
        category: "Drainage Problems",
        ward: "Ward 03",
        location: "Gandhi Nagar",
        address: "Lane 3, Near Primary School, Gandhi Nagar, Ward 03",
        priority: "High",
        status: "Resolved",
        deptCode: "DEPT-DRN",
        citizenIdx: 0,
        createdDaysAgo: 102,
        resolvedDaysAgo: 96,
        officerRemarks: "Desilting jetting machine scheduled.",
        resolutionNotes:
          "Drainage line desilted and broken precast slab replaced.",
        rating: 5,
        feedbackComment: "Waterlogging completely stopped after desilting.",
      },
      {
        complaintId: "CMP-2026-0004",
        title: "Non-functional LED street lights along Shastri Nagar Park",
        description:
          "Seven consecutive LED street light poles along the northern boundary of Shastri Nagar Park have been off for a week, making evening walks unsafe.",
        category: "Street Light Issues",
        ward: "Ward 05",
        location: "Shastri Nagar",
        address: "North Park Boundary Road, Shastri Nagar, Ward 05",
        priority: "Medium",
        status: "Resolved",
        deptCode: "DEPT-LGT",
        citizenIdx: 3,
        createdDaysAgo: 90,
        resolvedDaysAgo: 86,
        officerRemarks: "Timer relay and feeder cable inspected.",
        resolutionNotes:
          "Faulty feeder contactor replaced and 3 burnt LED drivers changed.",
        rating: 5,
        feedbackComment: "All street lights are working brightly now.",
      },
      {
        complaintId: "CMP-2026-0005",
        title: "Drinking water pipeline leakage near Bus Stand Gate 2",
        description:
          "Clean municipal drinking water is continuously leaking from an underground valve joint near Bus Stand Area Gate 2, reducing water pressure in nearby houses.",
        category: "Water Supply",
        ward: "Ward 02",
        location: "Bus Stand Area",
        address: "Near Gate 2 Booking Counter, Bus Stand Area, Ward 02",
        priority: "Urgent",
        status: "Resolved",
        deptCode: "DEPT-WTR",
        citizenIdx: 1,
        createdDaysAgo: 78,
        resolvedDaysAgo: 74,
        officerRemarks: "Emergency valve repair crew assigned.",
        resolutionNotes:
          "Damaged rubber gasket and sluice valve collar replaced; pressure restored.",
        rating: 4,
        feedbackComment: "Good response by the water repair team.",
      },
      {
        complaintId: "CMP-2026-0006",
        title: "Public toilet block near Civil Lines requires urgent cleaning",
        description:
          "The municipal public sanitation complex near Civil Lines District Court lacks running tap water and regular disinfection.",
        category: "Public Sanitation",
        ward: "Ward 06",
        location: "Civil Lines",
        address: "District Court Road, Civil Lines, Ward 06",
        priority: "High",
        status: "Resolved",
        deptCode: "DEPT-HLT",
        citizenIdx: 1,
        createdDaysAgo: 66,
        resolvedDaysAgo: 62,
        officerRemarks: "Sanitation contractor issued warning and deployed team.",
        resolutionNotes:
          "Overhead tank refilled, broken taps replaced, and deep sanitization completed.",
        rating: 4,
        feedbackComment: "Much cleaner now.",
      },
      {
        complaintId: "CMP-2026-0007",
        title: "Broken footpath tiles and open culvert near Main Market",
        description:
          "Pedestrian footpath tiles near the vegetable mandi in Main Market have collapsed over a small culvert, posing danger to elderly pedestrians.",
        category: "Road Damage",
        ward: "Ward 01",
        location: "Main Market",
        address: "Vegetable Mandi Corner, Main Market, Ward 01",
        priority: "High",
        status: "In Progress",
        deptCode: "DEPT-ROAD",
        citizenIdx: 2,
        createdDaysAgo: 45,
        officerRemarks: "Civil contractor mobilized; RCC slab curing underway.",
      },
      {
        complaintId: "CMP-2026-0008",
        title: "Missed door-to-door garbage collection in Ward 04 lanes",
        description:
          "Garbage collection tipper van has skipped inner lanes of Railway Station Road for 4 consecutive days, causing waste bags to pile up outside gates.",
        category: "Garbage Collection",
        ward: "Ward 04",
        location: "Railway Station Road",
        address: "Subhash Colony Lane 2, Railway Station Road, Ward 04",
        priority: "High",
        status: "In Progress",
        deptCode: "DEPT-SAN",
        citizenIdx: 0,
        createdDaysAgo: 38,
        officerRemarks: "Backup collection vehicle routed to Ward 04 inner lanes.",
      },
      {
        complaintId: "CMP-2026-0009",
        title: "Unauthorized commercial shed encroaching public footpath",
        description:
          "An illegal temporary iron shed and concrete ramp have been constructed on the public footpath blocking pedestrian movement near Bus Stand Area.",
        category: "Illegal Construction",
        ward: "Ward 02",
        location: "Bus Stand Area",
        address: "Shop Row 4, Bus Stand Area, Ward 02",
        priority: "Medium",
        status: "Assigned",
        deptCode: "DEPT-ROAD",
        citizenIdx: 3,
        createdDaysAgo: 31,
        officerRemarks: "Site inspection notice issued by Enforcement Wing.",
      },
      {
        complaintId: "CMP-2026-0010",
        title: "Low water pressure and muddy tap water in Shastri Nagar",
        description:
          "Morning water supply in Shastri Nagar Block C is arriving with muddy sediments and very low pressure for the past five days.",
        category: "Water Supply",
        ward: "Ward 05",
        location: "Shastri Nagar",
        address: "Block C, House 20-35 Row, Shastri Nagar, Ward 05",
        priority: "Urgent",
        status: "In Progress",
        deptCode: "DEPT-WTR",
        citizenIdx: 3,
        createdDaysAgo: 26,
        officerRemarks: "Water sample collected; main line scouring in progress.",
      },
      {
        complaintId: "CMP-2026-0011",
        title: "Missing manhole cover on Gandhi Nagar main crossroad",
        description:
          "A cast-iron manhole cover has broken and fallen inside the sewer chamber on Gandhi Nagar Crossroad, creating a severe hazard at night.",
        category: "Drainage Problems",
        ward: "Ward 03",
        location: "Gandhi Nagar",
        address: "Central Crossroad, Gandhi Nagar, Ward 03",
        priority: "Urgent",
        status: "Resolved",
        deptCode: "DEPT-DRN",
        citizenIdx: 0,
        createdDaysAgo: 24,
        resolvedDaysAgo: 22,
        officerRemarks: "Barricaded immediately and new SFRC cover ordered.",
        resolutionNotes: "Heavy-duty SFRC manhole cover installed and leveled.",
        rating: 5,
        feedbackComment: "Very fast emergency fix!",
      },
      {
        complaintId: "CMP-2026-0012",
        title: "Illegal waste dumping near Ward 04 goods yard",
        description:
          "Construction debris and household garbage are being dumped nightly on the open municipal plot along Railway Station Road.",
        category: "Garbage Collection",
        ward: "Ward 04",
        location: "Railway Station Road",
        address: "Adjacent Goods Shed Plot, Railway Station Road, Ward 04",
        priority: "Medium",
        status: "Assigned",
        deptCode: "DEPT-SAN",
        citizenIdx: 2,
        createdDaysAgo: 20,
        officerRemarks: "JCB clearance and warning signage scheduled.",
      },
      {
        complaintId: "CMP-2026-0013",
        title: "Flickering high-mast street light at Bus Stand Circle",
        description:
          "The 16-meter high-mast street light at Bus Stand Circle keeps flickering and trips every 20 minutes during the night.",
        category: "Street Light Issues",
        ward: "Ward 02",
        location: "Bus Stand Area",
        address: "Bus Stand Main Circle, Ward 02",
        priority: "Medium",
        status: "Resolved",
        deptCode: "DEPT-LGT",
        citizenIdx: 1,
        createdDaysAgo: 18,
        resolvedDaysAgo: 15,
        officerRemarks: "Hydraulic ladder van assigned.",
        resolutionNotes: "Loose MCB terminal tightened and 2 floodlight chokes replaced.",
        rating: 4,
        feedbackComment: "Circle lighting is stable again.",
      },
      {
        complaintId: "CMP-2026-0014",
        title: "Mosquito breeding and stagnant water behind Gandhi Nagar Park",
        description:
          "Stagnant rainwater in an abandoned trench behind Gandhi Nagar Park has become a mosquito breeding hotspot; fogging is urgently needed.",
        category: "Public Sanitation",
        ward: "Ward 03",
        location: "Gandhi Nagar",
        address: "Rear Boundary, Gandhi Nagar Community Park, Ward 03",
        priority: "High",
        status: "In Progress",
        deptCode: "DEPT-HLT",
        citizenIdx: 0,
        createdDaysAgo: 15,
        officerRemarks: "Larvicide spray done; thermal fogging scheduled for evening.",
      },
      {
        complaintId: "CMP-2026-0015",
        title: "Road cave-in near Civil Lines Water Tank junction",
        description:
          "A 4-foot wide section of the road asphalt has caved in near Civil Lines Water Tank junction, threatening passing vehicles.",
        category: "Road Damage",
        ward: "Ward 06",
        location: "Civil Lines",
        address: "Water Tank Junction, Civil Lines, Ward 06",
        priority: "Urgent",
        status: "Assigned",
        deptCode: "DEPT-ROAD",
        citizenIdx: 1,
        createdDaysAgo: 12,
        officerRemarks: "Joint inspection with Water Supply Dept initiated.",
      },
      {
        complaintId: "CMP-2026-0016",
        title: "Open sewer overflow near Shastri Nagar Dispensary",
        description:
          "Sewage water is overflowing onto the street from an inspection chamber outside Shastri Nagar Dispensary causing unhygienic conditions.",
        category: "Drainage Problems",
        ward: "Ward 05",
        location: "Shastri Nagar",
        address: "Dispensary Road, Shastri Nagar, Ward 05",
        priority: "Urgent",
        status: "In Progress",
        deptCode: "DEPT-DRN",
        citizenIdx: 3,
        createdDaysAgo: 10,
        officerRemarks: "Suction tanker deployed to clear downstream blockage.",
      },
      {
        complaintId: "CMP-2026-0017",
        title: "Broken speed breaker markings and damaged divider in Ward 01",
        description:
          "Unmarked damaged speed breaker and broken concrete divider stones near Main Market entrance are causing night-time vehicle damage.",
        category: "Road Damage",
        ward: "Ward 01",
        location: "Main Market",
        address: "North Entrance Arch, Main Market, Ward 01",
        priority: "Medium",
        status: "Under Review",
        deptCode: null,
        citizenIdx: 2,
        createdDaysAgo: 8,
        officerRemarks: "Under initial verification by Municipal Control Room.",
      },
      {
        complaintId: "CMP-2026-0018",
        title: "Garbage collection point overflowing near Ward 04 Mandir",
        description:
          "Daily waste bins near Hanuman Mandir on Railway Station Road are overflowing onto the footpath due to insufficient bin capacity.",
        category: "Garbage Collection",
        ward: "Ward 04",
        location: "Railway Station Road",
        address: "Near Hanuman Mandir, Railway Station Road, Ward 04",
        priority: "High",
        status: "Submitted",
        deptCode: null,
        citizenIdx: 0,
        createdDaysAgo: 6,
      },
      {
        complaintId: "CMP-2026-0019",
        title: "Duplicate submission regarding private garden trimming",
        description:
          "Request to trim ornamental plants inside a private residential compound wall in Civil Lines.",
        category: "Other Civic Issues",
        ward: "Ward 06",
        location: "Civil Lines",
        address: "Bungalow 14, Civil Lines, Ward 06",
        priority: "Low",
        status: "Rejected",
        deptCode: "DEPT-HLT",
        citizenIdx: 1,
        createdDaysAgo: 28,
        officerRemarks:
          "Rejected: Maintenance inside private residential premises falls outside municipal jurisdiction.",
        resolutionNotes:
          "Complaint closed as private property maintenance is not covered under municipal civic works.",
      },
      {
        complaintId: "CMP-2026-0020",
        title: "Street light pole tilted after storm in Gandhi Nagar",
        description:
          "A metallic street light pole near Gandhi Nagar Post Office is leaning dangerously over the road after last night's strong winds.",
        category: "Street Light Issues",
        ward: "Ward 03",
        location: "Gandhi Nagar",
        address: "Post Office Lane, Gandhi Nagar, Ward 03",
        priority: "High",
        status: "Assigned",
        deptCode: "DEPT-LGT",
        citizenIdx: 0,
        createdDaysAgo: 5,
        officerRemarks: "Safety crew dispatched to straighten and re-grout pole base.",
      },
      {
        complaintId: "CMP-2026-0021",
        title: "Blocked roadside drain near Main Market Cloth Bazaar",
        description:
          "Shopfront drainage channel in Main Market Cloth Bazaar is choked with packaging plastic, causing backflow onto the walkway.",
        category: "Drainage Problems",
        ward: "Ward 01",
        location: "Main Market",
        address: "Cloth Bazaar Row, Main Market, Ward 01",
        priority: "Medium",
        status: "Under Review",
        deptCode: null,
        citizenIdx: 2,
        createdDaysAgo: 4,
        officerRemarks: "Queued for Drainage Department inspection.",
      },
      {
        complaintId: "CMP-2026-0022",
        title: "Stray dog menace and garbage scatter near Bus Stand",
        description:
          "Uncollected food waste near Bus Stand canteen is attracting packs of aggressive stray dogs early in the morning.",
        category: "Public Sanitation",
        ward: "Ward 02",
        location: "Bus Stand Area",
        address: "Canteen Lane, Bus Stand Area, Ward 02",
        priority: "Medium",
        status: "Submitted",
        deptCode: null,
        citizenIdx: 3,
        createdDaysAgo: 3,
      },
      {
        complaintId: "CMP-2026-0023",
        title: "Unauthorized boundary wall blocking drainage lane in Ward 05",
        description:
          "A newly built brick boundary wall has blocked the municipal service & drainage lane behind Shastri Nagar Sector 2.",
        category: "Illegal Construction",
        ward: "Ward 05",
        location: "Shastri Nagar",
        address: "Service Lane Behind Plots 40-44, Shastri Nagar, Ward 05",
        priority: "High",
        status: "Submitted",
        deptCode: null,
        citizenIdx: 3,
        createdDaysAgo: 2,
      },
      {
        complaintId: "CMP-2026-0024",
        title: "Damaged overhead water tank overflow pipe in Ward 04",
        description:
          "The municipal overhead water tank near Railway Station Road overflows for an hour every morning, wasting thousands of liters of water.",
        category: "Water Supply",
        ward: "Ward 04",
        location: "Railway Station Road",
        address: "Municipal Overhead Tank Compound, Railway Station Road, Ward 04",
        priority: "High",
        status: "Under Review",
        deptCode: null,
        citizenIdx: 0,
        createdDaysAgo: 1,
        officerRemarks: "Verified by control room; pending Water Supply Dept assignment.",
      },
    ];

    let insertedCount = 0;

    for (const item of sampleComplaints) {
      const exists = await Complaint.findOne({ complaintId: item.complaintId });
      if (exists) continue;

      const citizen = citizens[item.citizenIdx % citizens.length];
      const dept = item.deptCode ? deptByCode[item.deptCode] : null;
      const officer = item.deptCode ? officersByDeptCode[item.deptCode] : null;
      const createdAt = daysAgo(item.createdDaysAgo, 9);
      const resolvedAt = item.resolvedDaysAgo
        ? daysAgo(item.resolvedDaysAgo, 17)
        : null;

      const history = [
        {
          status: "Submitted",
          remark: "Complaint registered by citizen via civic portal.",
          updatedBy: citizen._id,
          updatedByName: citizen.name,
          updatedByRole: "citizen",
          timestamp: createdAt,
        },
      ];

      if (["Under Review", "Assigned", "In Progress", "Resolved", "Rejected"].includes(item.status)) {
        history.push({
          status: "Under Review",
          remark: "Complaint verified by Municipal Control Room.",
          updatedBy: admin._id,
          updatedByName: admin.name,
          updatedByRole: "admin",
          timestamp: new Date(createdAt.getTime() + 4 * 3600 * 1000),
        });
      }

      if (dept && ["Assigned", "In Progress", "Resolved", "Rejected"].includes(item.status)) {
        history.push({
          status: "Assigned",
          remark: `Assigned to ${dept.name}${officer ? ` (Officer: ${officer.name})` : ""}.`,
          updatedBy: admin._id,
          updatedByName: admin.name,
          updatedByRole: "admin",
          timestamp: new Date(createdAt.getTime() + 12 * 3600 * 1000),
        });
      }

      if (["In Progress", "Resolved"].includes(item.status)) {
        history.push({
          status: "In Progress",
          remark: item.officerRemarks || "Field inspection and repair initiated.",
          updatedBy: officer?._id || admin._id,
          updatedByName: officer?.name || admin.name,
          updatedByRole: officer ? "officer" : "admin",
          timestamp: new Date(createdAt.getTime() + 28 * 3600 * 1000),
        });
      }

      if (item.status === "Resolved") {
        history.push({
          status: "Resolved",
          remark: item.resolutionNotes || "Issue resolved and verified on site.",
          updatedBy: officer?._id || admin._id,
          updatedByName: officer?.name || admin.name,
          updatedByRole: officer ? "officer" : "admin",
          timestamp: resolvedAt || new Date(),
        });
      }

      if (item.status === "Rejected") {
        history.push({
          status: "Rejected",
          remark: item.officerRemarks || "Closed as outside municipal scope.",
          updatedBy: admin._id,
          updatedByName: admin.name,
          updatedByRole: "admin",
          timestamp: new Date(createdAt.getTime() + 24 * 3600 * 1000),
        });
      }

      const createdComplaint = await Complaint.create({
        complaintId: item.complaintId,
        title: item.title,
        description: item.description,
        category: item.category,
        citizen: citizen._id,
        citizenName: citizen.name,
        contactNumber: citizen.phone,
        contactEmail: citizen.email,
        ward: item.ward,
        location: item.location,
        address: item.address,
        priority: item.priority,
        status: item.status,
        department: dept?._id || null,
        assignedOfficer: officer?._id || null,
        officerRemarks: item.officerRemarks || "",
        resolutionNotes: item.resolutionNotes || "",
        statusHistory: history,
        feedback: item.rating
          ? {
              rating: item.rating,
              comment: item.feedbackComment || "",
              submittedAt: resolvedAt || new Date(),
            }
          : null,
        resolvedAt,
        createdAt,
        updatedAt: resolvedAt || createdAt,
      });

      if (item.rating) {
        await Feedback.findOneAndUpdate(
          { complaint: createdComplaint._id },
          {
            complaint: createdComplaint._id,
            complaintCode: createdComplaint.complaintId,
            citizen: citizen._id,
            rating: item.rating,
            comment: item.feedbackComment || "",
          },
          { upsert: true, new: true }
        );
      }

      if (["Submitted", "Under Review", "Assigned", "In Progress"].includes(item.status)) {
        await Notification.create({
          user: citizen._id,
          complaint: createdComplaint._id,
          complaintCode: createdComplaint.complaintId,
          message: `Complaint ${createdComplaint.complaintId} is currently "${createdComplaint.status}".`,
          isRead: false,
        });
      }

      insertedCount += 1;
    }

    console.log(
      `Seed completed successfully. Added ${insertedCount} new sample complaints (existing users/records preserved).`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Seed Error:", error);
    process.exit(1);
  }
};

runSeed();
