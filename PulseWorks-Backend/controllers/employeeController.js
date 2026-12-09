// Task 8: employees are kept in an in-memory array (reset on every restart).
const AppError = require("../utils/AppError");
const pick = require("../utils/pick");

let employees = [
  { id: 1, name: "Arun Kumar", email: "arun@pulseworks.ai", department: "Engineering", position: "Developer" },
  { id: 2, name: "John Mathew", email: "john@pulseworks.ai", department: "Design", position: "UI/UX Designer" },
];
let nextId = 3;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = ["name", "email", "department", "position"];

const parseId = (raw) => {
  if (!/^\d+$/.test(String(raw))) throw new AppError("Employee ID must be a positive integer", 400);
  return Number(raw);
};

const validate = (data, { partial = false } = {}) => {
  const errors = [];
  for (const key of FIELDS) {
    if (data[key] !== undefined && typeof data[key] !== "string") errors.push({ field: key, message: `${key} must be a string` });
  }
  if (!partial) {
    if (!data.name || !String(data.name).trim()) errors.push({ field: "name", message: "name is required" });
    if (!data.email || !String(data.email).trim()) errors.push({ field: "email", message: "email is required" });
  }
  if (data.name !== undefined && typeof data.name === "string" && !data.name.trim()) errors.push({ field: "name", message: "name cannot be empty" });
  if (typeof data.email === "string" && data.email && !EMAIL_REGEX.test(data.email)) errors.push({ field: "email", message: "email is invalid" });
  if (errors.length) throw new AppError("Validation failed", 400, errors);
};

const getEmployees = (req, res) => res.json({ success: true, count: employees.length, data: employees });

const getEmployee = (req, res) => {
  const employee = employees.find((e) => e.id === parseId(req.params.id));
  if (!employee) throw new AppError("Employee not found", 404);
  res.json({ success: true, data: employee });
};

const createEmployee = (req, res) => {
  const data = pick(req.body, FIELDS);
  validate(data);
  const employee = { id: nextId++, name: data.name.trim(), email: data.email.trim().toLowerCase(), department: data.department || "", position: data.position || "" };
  employees.push(employee);
  res.status(201).json({ success: true, data: employee });
};

const updateEmployee = (req, res) => {
  const employee = employees.find((e) => e.id === parseId(req.params.id));
  if (!employee) throw new AppError("Employee not found", 404);
  const data = pick(req.body, FIELDS);
  if (Object.keys(data).length === 0) throw new AppError("No valid fields to update", 400);
  validate(data, { partial: true });
  Object.assign(employee, data);
  res.json({ success: true, data: employee });
};

const deleteEmployee = (req, res) => {
  const id = parseId(req.params.id);
  const index = employees.findIndex((e) => e.id === id);
  if (index === -1) throw new AppError("Employee not found", 404);
  const [removed] = employees.splice(index, 1);
  res.json({ success: true, message: "Employee deleted", data: removed });
};

module.exports = { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee };
