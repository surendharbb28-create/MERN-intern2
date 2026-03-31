const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env and add your Atlas connection string.");
  }
  const conn = await mongoose.connect(uri, { dbName: "pulseworksDB", serverSelectionTimeoutMS: 10000 });
  const Activity = require("../models/Activity");
  try {
    await Activity.collection.dropIndex("recipients_1_readBy_1_createdAt_-1");
  } catch (error) {
    if (![26, 27].includes(error.code)) throw error;
  }
  console.log(`MongoDB connected: ${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
