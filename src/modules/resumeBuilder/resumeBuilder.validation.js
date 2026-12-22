import { z } from "zod";

const isValidUrl = (value) => {
  if (!value) return true;
  try {
    const url = new URL(/^(https?:)?\/\//i.test(value) ? value : `https://${value}`);
    return ["http:", "https:"].includes(url.protocol) && url.hostname.includes(".");
  } catch {
    return false;
  }
};

const optionalText = z.string().optional();
const email = z
  .string()
  .refine((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
    message: "Enter a valid email address.",
  })
  .optional();
const url = z.string().refine(isValidUrl, { message: "Enter a valid URL." }).optional();

const entrySchema = (shape, requiredFields = []) =>
  z.object(shape).strict().superRefine((entry, context) => {
    const hasValues = Object.values(entry).some((value) =>
      typeof value === "string" ? Boolean(value.trim()) : Array.isArray(value) && value.length > 0,
    );
    if (!hasValues) return;

    requiredFields.forEach((field) => {
      if (!entry[field]?.trim()) {
        context.addIssue({
          code: "custom",
          message: `${field} is required.`,
          path: [field],
        });
      }
    });

    const startDate = entry.startDate;
    const endDate = entry.endDate;
    if (startDate && Number.isNaN(Date.parse(startDate))) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid start date.",
        path: ["startDate"],
      });
    }
    if (endDate && endDate !== "Present" && Number.isNaN(Date.parse(endDate))) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid end date.",
        path: ["endDate"],
      });
    } else if (
      startDate &&
      endDate &&
      endDate !== "Present" &&
      Date.parse(endDate) < Date.parse(startDate)
    ) {
      context.addIssue({
        code: "custom",
        message: "End date must be after start date.",
        path: ["endDate"],
      });
    }
  });

const profileSchema = z
  .object({
    name: optionalText,
    title: optionalText,
    email,
    phone: z
      .string()
      .refine((value) => {
        const digits = value.replace(/\D/g, "").length;
        return !value || (/^[+\d][\d\s().-]*$/.test(value) && digits >= 7 && digits <= 15);
      }, { message: "Enter a valid phone number." })
      .optional(),
    location: optionalText,
    linkedin: url,
    github: url,
    website: url,
  })
  .strict()
  .partial()
  .superRefine((profile, context) => {
    const hasValues = Object.values(profile).some(
      (value) => typeof value === "string" && value.trim(),
    );
    if (hasValues && !profile.name?.trim()) {
      context.addIssue({
        code: "custom",
        message: "Full name is required.",
        path: ["name"],
      });
    }
  });

const resumeUpdateSchema = z
  .object({
    profile: profileSchema.optional(),
    summary: optionalText,
    experience: z
      .array(
        entrySchema(
          {
            role: optionalText,
            company: optionalText,
            location: optionalText,
            startDate: optionalText,
            endDate: optionalText,
            description: optionalText,
          },
          ["role", "company", "startDate", "description"],
        ),
      )
      .optional(),
    education: z
      .array(
        entrySchema(
          {
            school: optionalText,
            degree: optionalText,
            field: optionalText,
            location: optionalText,
            startDate: optionalText,
            endDate: optionalText,
            details: optionalText,
          },
          ["school", "degree"],
        ),
      )
      .optional(),
    skills: z.array(z.string()).optional(),
    projects: z
      .array(
        entrySchema(
          {
            name: optionalText,
            role: optionalText,
            url,
            startDate: optionalText,
            endDate: optionalText,
            description: optionalText,
            technologies: z.array(z.string()).optional(),
          },
          ["name"],
        ),
      )
      .optional(),
    certifications: z
      .array(
        entrySchema(
          { name: optionalText, issuer: optionalText, date: optionalText, url },
          ["name"],
        ),
      )
      .optional(),
    achievements: z
      .array(
        entrySchema(
          { title: optionalText, date: optionalText, description: optionalText },
          ["title"],
        ),
      )
      .optional(),
    languages: z
      .array(
        entrySchema({ name: optionalText, proficiency: optionalText }, ["name"]),
      )
      .optional(),
    references: z
      .array(
        entrySchema(
          {
            name: optionalText,
            relationship: optionalText,
            email,
            phone: optionalText,
          },
          ["name"],
        ),
      )
      .optional(),
    customSections: z
      .array(
        entrySchema({ title: optionalText, content: optionalText }, ["title", "content"]),
      )
      .optional(),
    template: z
      .enum(["modern", "modern-pro", "classic", "minimal", "creative", "sidebar", "executive"])
      .optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one valid resume section is required.",
  });

export default resumeUpdateSchema;
