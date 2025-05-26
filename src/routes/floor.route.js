const express = require('express');
const floorController = require('../controllers/floor.controller');

const router = express.Router();

router.get('/get-list-floors', floorController.getAllFloor);

module.exports = router;