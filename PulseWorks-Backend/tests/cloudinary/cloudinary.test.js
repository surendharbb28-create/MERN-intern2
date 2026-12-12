const { Writable } = require("node:stream");
const request = require("supertest");
const app = require("../../app");
const cloudinary = require("../../config/cloudinaryConfig");
const Project = require("../../models/Project");
const Task = require("../../models/Task");
const { createUser, authorizationFor } = require("../helpers/testHelpers");

const successfulUploadStream = (result) => (_options, callback) =>
  new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
    final(done) {
      callback(null, result);
      done();
    },
  });

describe("Cloudinary integrations", () => {
  test("uploads user avatars through the mocked Cloudinary stream", async () => {
    const admin = await createUser({ role: "Admin", email: "avatar.admin@example.com" });
    const employee = await createUser({ email: "avatar.employee@example.com" });
    cloudinary.uploader.upload_stream.mockImplementation(successfulUploadStream({
      secure_url: "https://res.cloudinary.test/avatar.png",
      public_id: "pulseworks/avatars/avatar",
    }));

    const response = await request(app)
      .post(`/api/users/${employee.id}/avatar`)
      .set("Authorization", authorizationFor(admin))
      .attach("avatar", Buffer.from("fake image bytes"), { filename: "avatar.png", contentType: "image/png" });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      avatar: "https://res.cloudinary.test/avatar.png",
      profileImage: "https://res.cloudinary.test/avatar.png",
    });
    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(1);
    expect(cloudinary.uploader.upload_stream.mock.calls[0][0]).toMatchObject({ folder: "pulseworks/avatars" });
  });

  test("reports Cloudinary upload failures without making a network request", async () => {
    const admin = await createUser({ role: "Admin", email: "failed.avatar.admin@example.com" });
    const employee = await createUser({ email: "failed.avatar.employee@example.com" });
    cloudinary.uploader.upload_stream.mockImplementation((_options, callback) =>
      new Writable({
        write(_chunk, _encoding, done) {
          done();
        },
        final(done) {
          callback(new Error("Mock Cloudinary upload failed"));
          done();
        },
      })
    );
    const logError = jest.spyOn(console, "error").mockImplementation(() => {});

    try {
      const response = await request(app)
        .post(`/api/users/${employee.id}/avatar`)
        .set("Authorization", authorizationFor(admin))
        .attach("avatar", Buffer.from("fake image bytes"), { filename: "avatar.png", contentType: "image/png" });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(1);
    } finally {
      logError.mockRestore();
    }
  });

  test("mocks deletion of a task image during task removal", async () => {
    const manager = await createUser({ role: "Manager", email: "image.manager@example.com" });
    const project = await Project.create({
      name: "Image Cleanup Project",
      startDate: "2030-01-01",
      endDate: "2030-02-01",
      projectManager: manager.id,
    });
    const task = await Task.create({
      title: "Remove image",
      description: "Verify image deletion",
      project: project.id,
      createdBy: manager.id,
      dueDate: "2030-01-15",
      imageUrl: "https://res.cloudinary.test/task.png",
      imagePublicId: "pulseworks/tasks/task",
    });

    const response = await request(app)
      .delete(`/api/tasks/${task.id}`)
      .set("Authorization", authorizationFor(manager));

    expect(response.status).toBe(200);
    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("pulseworks/tasks/task");
    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(1);
  });
});
