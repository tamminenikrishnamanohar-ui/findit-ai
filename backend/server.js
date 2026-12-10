import express from "express";
import cors from "cors";
import matchesRouter from "./api/matches.js";

const app = express();

const PORT = process.env.PORT || 3000;

// Middleware: allows our server to read JSON requests
app.use(express.json());
app.use(
  cors({
    origin: "http://127.0.0.1:8080",
    methods: ["GET", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  })
);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "FindIt AI Backend",
  });
});

// Item matching API
app.use("/api/matches", matchesRouter);

// Start the server
app.listen(PORT, () => {
  console.log(`FindIt AI server running on port ${PORT}`);
});
