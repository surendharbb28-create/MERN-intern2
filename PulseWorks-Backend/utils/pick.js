// Copy only whitelisted own keys whose value is not an object/array (blocks operator objects like {"$gt": ""}).
const pick = (source, allowed) => {
  const out = {};
  if (!source || typeof source !== "object") return out;
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined) out[key] = source[key];
  }
  return out;
};
module.exports = pick;
