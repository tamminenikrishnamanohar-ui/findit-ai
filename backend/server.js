import express from "express";
import cors from "cors";
import matchesRouter from "./api/matches.js";

const app = express();

app.use(express.json());

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        "http://127.0.0.1:8080",
        process.env.FRONTEND_URL,
      ].filter(Boolean);

      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  })
);

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "FindIt AI Backend",
  });
});

app.use("/api/matches", matchesRouter);

export default app;

if (process.env.VERCEL !== "1") {
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`FindIt AI server running on port ${PORT}`);
  });
}
