import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import assetsRoutes from "./routes/assetsRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import employeeRoutes from "./routes/employeeRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import departmentRoutes from "./routes/departmentRoutes.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: "https://asset-tracker-application-igkfnwuh8-vaishnavi11-pawars-projects.vercel.app",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Hello DevOps!",
    application: "Simple Node.js App"
  });
});


app.get("/health", (req, res) => {
  res.json({
    status: "healthy"
  });
});

// Authentication APIs
app.use("/api/admin", adminRoutes);
app.use("/api", authRoutes);
app.use("/api/users", userRoutes);
// Asset APIs
app.use("/api/assets", assetsRoutes);
// Employees APIs
app.use("/api/employees", employeeRoutes);
// Department APIs
app.use("/api/departments", departmentRoutes);
// Request workflow APIs
app.use("/api/requests", requestRoutes);
app.use("/api/dashboard", dashboardRoutes);

const PORT = process.env.PORT || 5000;


const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Stop the existing process or set a different PORT.`);
  } else {
      console.error("Server startup error:", error);
  }
  process.exitCode = 1;
});