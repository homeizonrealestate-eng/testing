const jwt = require("jsonwebtoken");
require("dotenv").config();

const SECURITY_KEY = process.env.SECURITY_KEY || "I am a bad boy";
const verifyAdminToken = async (req, res, next) => {
  try {
    let token;

    // 1. Check in Authorization header (Bearer <token>)
    const authHeader = req.header("Authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    // 2. If not in header, check in body
    if (!token && req.body && req.body.token) {
      token = req.body.token;
    }

    // 3. If token still not found, return error
    if (!token) {
      return res.status(401).json({
        result: false,
        message: "Token is required in either body or Authorization header",
      });
    }

    // 4. Verify and decode token
    const decoded = jwt.verify(token, SECURITY_KEY);

    // 5. Attach decoded data to request
    req.admin = decoded;

    // 6. Move to next middleware
    next();
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Token has expired"
        : err.name === "JsonWebTokenError"
        ? "Invalid token"
        : "Failed to authenticate token";

    return res.status(401).json({
      result: false,
      message,
    });
  }
};

module.exports = verifyAdminToken;
