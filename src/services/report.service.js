const ApiError = require('../utils/ApiError');
const userService = require('../services/user.service');
const { Task, Report, Room, Floor, GroupTask, User, Sequelize } = require('../../models');
const { StatusCodes } = require('http-status-codes');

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

const getListReports = async({ page, size, date, roomId, staffId}) => {
    try {
        const offset = page * size
        
        const whereClause = {
            date_today: date,
        }

        if(roomId){
            whereClause.room_id = roomId
        }
        if(staffId){
            whereClause.reported_by_id = staffId
        }

        const { count, rows: reportsFromDB} = await Report.findAndCountAll({
            include: [
                {
                    model: Room,
                    as:'room',
                    include:[
                        { model: Floor, as: 'floor'},
                        { 
                            model: GroupTask,
                            as: 'groupTaskByRoom',
                            include: [{ model: Task, as: 'groupTask'}]
                        }
                    ]
                },
                {
                    model: User,
                    as: 'reporter'
                }
            ],
            where: whereClause,
            order: [
                ['room', 'room_number', 'ASC']
            ],
            limit: size,
            offset: offset,
            distinct: true,
        });
        
        const totalPages = Math.ceil(count / size);
        const validReports = reportsFromDB
            .map(reportInstance => reportInstance.toJSON())
            .filter(report => 
                report.room);

        if (validReports.length === 0) {
            throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại bản ghi báo cáo ");
        }
        
        const formattedReports = validReports.map(report => {
            return {
                id: report.id,
                title: report.title,
                floorName: report.room.floor.name,
                roomName: `Phòng ${report.room.room_number}`,
                dueDate: report.room.groupTaskByRoom.due_date,
                startedAt: report.room.groupTaskByRoom.started_at,
                completedAt: report.room.groupTaskByRoom.completed_at,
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