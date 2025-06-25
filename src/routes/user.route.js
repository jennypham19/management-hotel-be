const express = require('express');
const validate = require('../middlewares/validate');
const userValidation = require('../validators/user.validator')
const userController = require('../controllers/user.controller');

const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post('/update-profile/:id', upload.single('avatar_url'), validate(userValidation.updatedProfile), userController.handleUpdateProfile);

router.get('/profile-user', userController.getProfileUserCreateTaskAttachedRoom);

router.patch('/check-out', userController.checkOut);

router.get('/get-list-user-attached-room-and-task', userController.getUserAttachedGroupTaskAndRoom);

router.get('/get-room-and-task-done-by-staff', userController.getTaskAndRoomAreDoneByStaff);

router.get('/get-list-user', userController.getListUser);

router.get('/get-total-rooms-and-minutes-done-staff', userController.getTotalRoomAndMinutesDoneByStaff);
module.exports = router;