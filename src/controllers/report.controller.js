const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const reportService = require('../services/report.service');

const createReportTask = catchAsync(async(req, res) => {
    const file = req.file;
    const report = await reportService.sendReport(req.body, file);
    res.status(StatusCodes.CREATED).send({
        success: true,
        message:"Gửi báo cáo thành công",
        data: report
    })
})

module.exports = {
    createReportTask,
}