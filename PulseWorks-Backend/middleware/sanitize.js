// Removes MongoDB operator keys ("$gt") and dotted keys ("a.b") from body, query and params, recursively.
// Mutates in place because Express 5 exposes req.query as a read-only getter.
const clean = (obj) => {
  if (!obj || typeof obj !== "object") return;
  for (const key of Object.keys(obj)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete obj[key];
    } else {
      clean(obj[key]);
    }
  }
};

const sanitize = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  clean(req.params);
  next();
};

module.exports = sanitize;
module.exports.clean = clean;
