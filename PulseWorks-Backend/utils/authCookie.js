const COOKIE_NAME = "pulseworks_token";

const getCookieToken = (cookieHeader = "") => {
  const tokenCookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  if (!tokenCookie) return null;
  try {
    return decodeURIComponent(tokenCookie.slice(COOKIE_NAME.length + 1));
  } catch {
    return null;
  }
};

const getCookieOptions = () => {
  const configuredSameSite = (process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
  const sameSite = ["lax", "strict", "none"].includes(configuredSameSite) ? configuredSameSite : "lax";
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/",
    maxAge: 24 * 60 * 60 * 1000,
  };
};

module.exports = { COOKIE_NAME, getCookieToken, getCookieOptions };
