const helmet = require("helmet");

// Security headers for a JSON API (no HTML is served).
const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "same-site" },
  referrerPolicy: { policy: "no-referrer" },
  hsts: { maxAge: 15552000, includeSubDomains: true },
});

module.exports = helmetConfig;
