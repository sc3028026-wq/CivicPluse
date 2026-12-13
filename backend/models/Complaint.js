import mongoose from "mongoose";

export const COMPLAINT_CATEGORIES = [
  "Road Damage",
  "Garbage Collection",
  "Water Supply",
  "Drainage Problems",
  "Street Light Issues",
  "Public Sanitation",
  "Illegal Construction",
  "Other Civic Issues",
];

export const COMPLAINT_STATUSES = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected",
];

export const COMPLAINT_PRIORITIES = ["Low", "Medium", "High", "Urgent"];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    remark: {
      type: String,
      trim: true,
      default: "",
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedByName: {
      type: String,
      default: "System",
    },
    updatedByRole: {
      type: String,
      default: "system",
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const feedbackSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    submittedAt: {
      type: Date,
    },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, "Complaint title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      required: [true, "Detailed description is required"],
      trim: true,
      minlength: [15, "Description must be at least 15 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: COMPLAINT_CATEGORIES,
        message: "Invalid complaint category",
      },
    },
    image: {
      type: String,
      default: "",
    },
    citizen: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    citizenName: {
      type: String,
      required: [true, "Citizen name is required"],
      trim: true,
    },
    contactNumber: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    ward: {
      type: String,
      required: [true, "Ward number is required"],
      trim: true,
    },
    location: {
      type: String,
      required: [true, "Area / Location Zone is required"],
      trim: true,
    },
    address: {
      type: String,
      required: [true, "Full address is required"],
      trim: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: "Medium",
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: "Submitted",
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Department",
      default: null,
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    officerRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: "",
    },
    resolutionImage: {
      type: String,
      default: "",
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    feedback: {
      type: feedbackSchema,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

complaintSchema.index({ citizen: 1, createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ ward: 1 });
complaintSchema.index({ department: 1, status: 1 });
complaintSchema.index({ assignedOfficer: 1 });

const Complaint = mongoose.model("Complaint", complaintSchema);
export default Complaint;
