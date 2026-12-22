import { Resume } from "./resumeBuilder.model.js";

const RESUME_FIELDS = [
  "profile",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "certifications",
  "achievements",
  "languages",
  "references",
  "customSections",
  "template",
];

export const getResume = (userId) => Resume.findOne({ userId }).lean();

export const saveResume = (userId, data) => {
  const resumeData = Object.fromEntries(
    RESUME_FIELDS.filter((field) => Object.hasOwn(data, field)).map((field) => [
      field,
      data[field],
    ]),
  );

  return Resume.findOneAndUpdate(
    { userId },
    { $set: resumeData, $setOnInsert: { userId } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();
};
