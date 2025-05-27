const express = require('express');
const validate = require('../middlewares/validate');
const taskValidation = require('../validators/task.validator');
const taskController = require('../controllers/task.controller');

const router = express.Router();
router.post('/create-task',  taskController.createTask);

module.exports = router;