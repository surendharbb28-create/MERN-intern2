const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env and add your Atlas connection string.");
  }
  const conn = await mongoose.connect(uri, { dbName: "pulseworksDB", serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected: ${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
