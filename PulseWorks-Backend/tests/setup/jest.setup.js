process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "pulseworks-jest-test-secret";
process.env.JWT_EXPIRES_IN = "1h";
delete process.env.MONGODB_URI;
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;
delete process.env.GEMINI_API_KEY;

jest.mock("../../config/cloudinaryConfig", () => ({
  uploader: {
    upload_stream: jest.fn(),
    destroy: jest.fn(),
  },
}));

const cloudinary = require("../../config/cloudinaryConfig");
const { startTestDatabase, clearTestDatabase, stopTestDatabase } = require("./testDatabase");

beforeEach(() => {
  cloudinary.uploader.upload_stream.mockReset();
  cloudinary.uploader.destroy.mockReset().mockResolvedValue({ result: "ok" });
});

beforeAll(startTestDatabase, 600000);
beforeEach(clearTestDatabase);
afterAll(stopTestDatabase);
