import {
  Construction,
  Trash2,
  Droplets,
  Waves,
  Lightbulb,
  ShieldCheck,
  Building2,
  HelpCircle,
} from "lucide-react";

export const ISSUE_CATEGORIES = [
  {
    name: "Road Damage",
    description: "Potholes, broken footpaths, cave-ins, damaged dividers",
    icon: Construction,
    colorClass: "icon-box-amber",
  },
  {
    name: "Garbage Collection",
    description: "Overflowing dustbins, missed pickups, open waste dumping",
    icon: Trash2,
    colorClass: "icon-box-teal",
  },
  {
    name: "Water Supply",
    description: "Pipeline leaks, low pressure, contaminated tap water",
    icon: Droplets,
    colorClass: "icon-box-blue",
  },
  {
    name: "Drainage Problems",
    description: "Clogged drains, open manholes, sewer overflow, waterlogging",
    icon: Waves,
    colorClass: "icon-box-navy",
  },
  {
    name: "Street Light Issues",
    description: "Non-working poles, flickering LEDs, dark residential lanes",
    icon: Lightbulb,
    colorClass: "icon-box-amber",
  },
  {
    name: "Public Sanitation",
    description: "Public toilets, mosquito fogging, vector & hygiene drives",
    icon: ShieldCheck,
    colorClass: "icon-box-green",
  },
  {
    name: "Illegal Construction",
    description: "Footpath encroachments, unauthorized commercial sheds",
    icon: Building2,
    colorClass: "icon-box-red",
  },
  {
    name: "Other Civic Issues",
    description: "General municipal grievances and public infrastructure requests",
    icon: HelpCircle,
    colorClass: "icon-box-blue",
  },
];

export const WARDS = [
  "Ward 01",
  "Ward 02",
  "Ward 03",
  "Ward 04",
  "Ward 05",
  "Ward 06",
];

export const LOCATION_ZONES = [
  "Main Market",
  "Bus Stand Area",
  "Gandhi Nagar",
  "Railway Station Road",
  "Shastri Nagar",
  "Civil Lines",
];

export const PRIORITIES = ["Low", "Medium", "High", "Urgent"];

export const STATUS_LIST = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected",
];

export const MUNICIPAL_ANNOUNCEMENTS = [
  {
    id: "ann-1",
    date: "Dec 2026",
    tag: "Monsoon & Drainage Drive",
    title: "Pre-Season Stormwater Desilting Across Wards 01 to 06",
    body: "Municipal Drainage Teams are conducting scheduled desilting and manhole cover inspections. Citizens can report blocked drains for priority clearance.",
  },
  {
    id: "ann-2",
    date: "Dec 2026",
    tag: "LED Upgrade",
    title: "Smart LED Street Light Feeder Automation in Shastri Nagar",
    body: "Automated dusk-to-dawn timers have been commissioned across 140 poles. Report dark spots or flickering poles using Complaint Registration.",
  },
  {
    id: "ann-3",
    date: "Nov 2026",
    tag: "Swachh Ward Initiative",
    title: "Extended Morning Tipper Schedule for Main Market & Railway Road",
    body: "Sanitation Department has added a secondary afternoon waste collection shift for high-footfall commercial zones.",
  },
];

export const formatDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatDateTime = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
