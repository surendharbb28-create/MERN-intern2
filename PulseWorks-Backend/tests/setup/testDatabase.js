const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

const MONGODB_VERSION = "7.0.14";
let mongoServer;

const startTestDatabase = async () => {
  mongoServer = await MongoMemoryServer.create({
    binary: { version: MONGODB_VERSION },
  });
  process.env.MONGODB_URI = mongoServer.getUri();
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "pulseworks_test" });
};

const clearTestDatabase = async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({}))
  );
};

const stopTestDatabase = async () => {
  try {
    await mongoose.disconnect();
  } finally {
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = undefined;
    }
    delete process.env.MONGODB_URI;
  }
};

module.exports = { startTestDatabase, clearTestDatabase, stopTestDatabase };
