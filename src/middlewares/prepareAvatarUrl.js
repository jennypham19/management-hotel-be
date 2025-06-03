const { uploadAvatar } = require('../services/user.service');

const prepareAvatarUrl = async (req, res, next) => {
  try {
    console.log('🟡 req.file:', req.file);
    if (req.file) {
      const fileSize = req.file.size;
      const maxSize = 10 * 1024 * 1024;
      if (fileSize > maxSize) {
        return res.status(400).json({ success: false, message: 'Image size exceeds 10MB limit' });
      }
      const avatarUrl = await uploadAvatar(req.file);

      console.log("✅ avatarUrl created:", avatarUrl);
      req.body.avatar_url = avatarUrl; // ép vào body để validate pass
      console.log('✅ req.body.avatar_url set:', req.body.avatar_url);
    }
    next();
  } catch (error) {
    console.error("Upload avatar error:", error);
    res.status(500).json({ success: false, message: 'Error uploading avatar' });
  }
};

module.exports = prepareAvatarUrl;