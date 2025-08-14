const ApiError = require('../utils/ApiError');
const userService = require('../services/user.service');
const { Task, Report, Room, Floor, GroupTask, User, Sequelize } = require('../../models');
const { StatusCodes } = require('http-status-codes');
const { Op } = require('sequelize');

const sendReport = async(reportData, file) => {
    const task = await Task.findByPk(reportData.task_id)
    if(!task) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại công việc");
    
    if(file){
        const fileSize = file.size;
        const maxSize = 10 * 1024 * 1024;
        if(fileSize > maxSize){
            throw new ApiError(StatusCodes.BAD_REQUEST,"Image size exceeds 10MB limit")
        }
        const imageUrl = await userService.uploadAvatar(file);
        reportData.image_url = imageUrl;
    }

    try {
        const created = await Report.create(reportData);
        await task.update({ is_reported: 1}) 
        const updatedTask = await Task.findByPk(task.id);
        return updatedTask;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Send report is failed "+ error.message)
    }
}

const getListReports = async({ page, size, date, roomId, staffId, searchTerm, status}) => {
    try {
        const offset = page * size
        
        // where cho GroupTask
        const groupTaskWhere = {};
        if (date) {
            groupTaskWhere.due_date = date;
        }
        if (roomId) {
            groupTaskWhere.room = roomId;
        }

        // where cho Report
        const reportWhere = {};
        if (staffId && staffId !== undefined) {
            reportWhere.reported_by_id = staffId;
        }

        if(searchTerm) {
            reportWhere[Op.or] = [
                { title: { [Op.iLike]: `%${searchTerm}%`}},
                { description: { [Op.iLike]: `%${searchTerm}%`}},
            ]
        }

        if(status) {
            reportWhere.status = status;
        }

        const { count, rows: reportsFromDB} = await Report.findAndCountAll({
            include: [
                {
                    model: Task,
                    as:'task',
                    include:[
                        { 
                            model: GroupTask,
                            as: 'groupTask',
                            where: Object.keys(groupTaskWhere).length > 0 ? groupTaskWhere : undefined,
                            required: Object.keys(groupTaskWhere).length > 0
                        }
                    ],
                    required: true
                },
                {
                    model: User,
                    as: 'reporter'
                }
            ],
            where: reportWhere,
            order: [
                ['task', 'groupTask', 'room', 'ASC']
            ],
            limit: size,
            offset: offset,
            distinct: true,
        });
        
        const totalPages = Math.ceil(count / size);
        
        const validReports = reportsFromDB
            .map(reportInstance => reportInstance.toJSON())
            .filter(report => report.task && report.task.groupTask);

        if (validReports.length === 0) {
            throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại bản ghi báo cáo ");
        }
        
        const formattedReports = validReports.map(report => {
            return {
                id: report.id,
                title: report.title,
                floorName: `Tầng ${report.task.groupTask.floor}`,
                roomName: `Phòng ${report.task.groupTask.room}`,
                dueDate: report.task.groupTask.due_date,
                startedAt: report.task.groupTask.started_at,
                completedAt: report.task.groupTask.completed_at,
                reporter: report.reporter.full_name,
                description: report.description,
                status: report.status,
                image_url: report.image_url,
            }
        });
        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            reports: formattedReports
        }
    } catch (error) {
        if(error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Lỗi xảy ra khi lấy báo cáo: "+ error.message);
    }
}

const approveReport = async(id) => {
    const reportInfo = await Report.findByPk(id);
    if(!reportInfo) throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy bản cáo cáo này");
    try {
        const updated  = await reportInfo.update(
            { status: 'resolved'}
        );
        if(!updated ) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại bản ghi nào để cập nhật")
        return reportInfo;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Duyệt báo cáo thất bại " + error.message )
    }
}

module.exports = {
    sendReport,
    getListReports,
    approveReport
}