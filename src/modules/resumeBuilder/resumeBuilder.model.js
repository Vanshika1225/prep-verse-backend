import mongoose from "mongoose";

const profileSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    title: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    linkedin: { type: String, default: "", trim: true },
    github: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, default: "", trim: true },
    company: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { _id: false },
);

const educationSchema = new mongoose.Schema(
  {
    school: { type: String, default: "", trim: true },
    degree: { type: String, default: "", trim: true },
    field: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    details: { type: String, default: "" },
  },
  { _id: false },
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    role: { type: String, default: "", trim: true },
    url: { type: String, default: "", trim: true },
    startDate: { type: String, default: "" },
    endDate: { type: String, default: "" },
    description: { type: String, default: "" },
    technologies: [{ type: String, trim: true }],
  },
  { _id: false },
);

const certificationSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    issuer: { type: String, default: "", trim: true },
    date: { type: String, default: "" },
    url: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true },
    date: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { _id: false },
);

const languageSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    proficiency: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const referenceSchema = new mongoose.Schema(
  {
    name: { type: String, default: "", trim: true },
    relationship: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
  },
  { _id: false },
);

const customSectionSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true },
    content: { type: String, default: "" },
  },
  { _id: false },
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    profile: { type: profileSchema, default: () => ({}) },
    summary: { type: String, default: "" },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    skills: { type: [String], default: [] },
    projects: { type: [projectSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    achievements: { type: [achievementSchema], default: [] },
    languages: { type: [languageSchema], default: [] },
    references: { type: [referenceSchema], default: [] },
    customSections: { type: [customSectionSchema], default: [] },
    template: {
      type: String,
      enum: [
        "modern",
        "modern-pro",
        "classic",
        "minimal",
        "creative",
        "sidebar",
        "executive",
      ],
      default: "modern-pro",
    },
  },
  { timestamps: true },
);

export const Resume = mongoose.model("Resume", resumeSchema);
