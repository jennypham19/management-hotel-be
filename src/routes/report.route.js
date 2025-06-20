const express = require('express');
const validate = require('../middlewares/validate');
const reportController = require('../controllers/report.controller');
const reportValidation = require('../validators/report.validator')
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post('/send-report-task', upload.single('image_url'), validate(reportValidation.reportTask), reportController.createReportTask);

router.get('/get-list-reports', reportController.getListReports)

router.patch('/approve-report', reportController.handleApproveReport)
module.exports = router;