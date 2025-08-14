const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const reportService = require('../services/report.service');
const ApiError = require('../utils/ApiError');

const createReportTask = catchAsync(async(req, res) => {
    const file = req.file;
    const report = await reportService.sendReport(req.body, file);
    res.status(StatusCodes.CREATED).send({
        success: true,
        message:"Gửi báo cáo thành công",
        data: report
    })
});

const getListReports = catchAsync(async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const roomId = req.query.roomId;
    const staffId = parseInt(req.query.staffId);
    const dateQuery = req.query.dueDate;
    const searchTerm = req.query.searchTerm;
    const status = req.query.status;
    let date;
    if(dateQuery){
        // Kiểm tra chuỗi hợp lệ theo định dạng YYYY-MM-DD
        const dateRegex  = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex .test(dateQuery)) {
            throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
        }
        date = dateQuery;    
    }else{
        date = new Date().toISOString().split('T')[0];
    }
    const result = await reportService.getListReports({ page, size, date, roomId, staffId, searchTerm, status});
    res.status(StatusCodes.OK).send({
        success: true,
        message: 'Lấy danh sách báo cáo thành công',
        data: result
    })
})

const handleApproveReport = catchAsync(async(req, res) => {
    const id = parseInt(req.query.id);
    const result = await reportService.approveReport(id)
    res.status(StatusCodes.OK).send({
        success: true,
        message: 'Duyệt báo cáo thành công',
        data: result
    })
})

module.exports = {
    createReportTask,
    getListReports,
    handleApproveReport
}