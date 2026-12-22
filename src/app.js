import cookieParser from "cookie-parser";
import express from "express";
import cors from "cors";
import authRoutes from "./modules/auth/auth.route.js";
import problemRoutes from "./modules/dsa/allProblems/allProblems.route.js";
import patternRoutes from "./modules/dsa/patternwise/patternwise.route.js";
import randomProblemRoutes from "./modules/dsa/randomProblems/randomProblems.route.js";
import studyPlannerRoute from "./modules/studyPlanner/studyPlanner.route.js";
import roadmapRoute from "./modules/roadmap/roadmap.route.js";
import contestsRoutes from "./modules/dsa/contests/contests.route.js";
import userRoutes from "./modules/users/users.route.js";
import jobRoutes from "./modules/jobOpenings/jobOpenings.route.js";
import jobTrackerRoutes from "./modules/jobTracker/jobTracker.route.js";
import dashboardRoutes from "./modules/dashboard/dashboard.route.js";
import notesDocsRoutes from "./modules/notes&docs/notes&docs.route.js";
import resumeBuilderRoutes from "./modules/resumeBuilder/resumeBuilder.route.js";
import errorHandler from "./middleware/error.middleware.js";
import morgan from "morgan";
import logger from "./utils/logger.js";

const allowedOrigins = [
  "http://localhost:5173",
  "https://prep-verse-frontend.vercel.app",
  "https://prep-verse-frontend-git-main-vanshikas-projects-21dfd3b4.vercel.app",
  "https://prep-verse-frontend-git-dev-vanshikas-projects-21dfd3b4.vercel.app",
  "https://prep-verse-frontend-4okl69xuo-vanshikas-projects-21dfd3b4.vercel.app",
];

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);

app.use(
  morgan("dev", {
    stream: {
      write: (message) => logger.http(message.trim()),
    },
  }),
);

app.use(errorHandler);

app.use("/static/resources", express.static("src/modules/notes&docs/resources"));

// authentication
app.use("/api/auth", authRoutes);

// dsa
app.use("/api/problems/randomProblem", randomProblemRoutes);
app.use("/api/problems/patternwise", patternRoutes);
app.use("/api/problems", problemRoutes);

// Contests
app.use("/api/contests", contestsRoutes);

// Study Planner
app.use("/api/study-planner", studyPlannerRoute);

// Roadmap
app.use("/api/roadmap", roadmapRoute);

// users
app.use("/api/users", userRoutes);

// Job openings
app.use("/api/job-openings", jobRoutes);

// Job Tracker
app.use("/api/job-tracker", jobTrackerRoutes);

// Dashboard
app.use("/api/dashboard", dashboardRoutes);

// Notes & Docs
app.use("/api/notes-docs", notesDocsRoutes);

// Resume Builder
app.use("/api/resume-builder", resumeBuilderRoutes);

export default app;
