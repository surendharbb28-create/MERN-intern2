# Cloudinary Profile Avatar Setup

## 1. Backend setup

```bash
cd PulseWorks-Backend
npm install
```

Create `.env` from the example:

```bash
cp .env.example .env
```

Edit `.env` and put your real Cloudinary secret:

```
CLOUDINARY_CLOUD_NAME=vkhhqght
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Also set your MongoDB URI if needed.

Start backend:

```bash
npm run dev
```

## 2. Frontend

```bash
cd PulseWorkAI
npm install
npm run dev
```

## 3. Test

1. Login / Register
2. Go to Profile page
3. Hover on the avatar circle → camera icon appears
4. Click and select an image
5. Image uploads to Cloudinary and shows immediately

## Files added / changed

### Backend
- config/cloudinaryConfig.js
- middleware/upload.js
- models/User.js (added avatar field)
- controllers/userController.js (added uploadAvatar)
- routes/userRoutes.js (added POST /:id/avatar)
- package.json (added cloudinary, multer, streamifier)
- .env.example

### Frontend
- src/services/userService.js (added uploadAvatar)
- src/pages/ProfilePage.jsx (avatar upload UI)
