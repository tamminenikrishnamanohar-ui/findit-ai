import "dotenv/config";
import { createUserSupabase } from "../services/userSupabase.js";

export async function authenticateUser(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authentication required. Please log in.",
      });
    }

    const accessToken = authorization.slice(7).trim();

    if (!accessToken) {
      return res.status(401).json({
        error: "A valid access token is required.",
      });
    }

    const userSupabase = createUserSupabase(accessToken);

    const { data, error } = await userSupabase.auth.getUser(accessToken);

    if (error || !data?.user) {
      return res.status(401).json({
        error: "Invalid or expired access token. Please log in again.",
      });
    }

    req.user = data.user;
    req.userSupabase = userSupabase;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      error: "Unable to verify authentication.",
    });
  }
}
