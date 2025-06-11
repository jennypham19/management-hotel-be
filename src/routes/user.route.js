const express = require('express');
const validate = require('../middlewares/validate');
const userValidation = require('../validators/user.validator')
const userController = require('../controllers/user.controller');

const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post('/update-profile/:id', upload.single('avatar_url'), validate(userValidation.updatedProfile), userController.handleUpdateProfile);

router.get('/profile-user', userController.getProfileUserCreateTaskAttachedRoom)
module.exports = router;