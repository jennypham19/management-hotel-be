const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { Task, Room, Sequelize, Floor } = require('../../models');
const { Op } = Sequelize;


const createTask = async (taskBody) => {
    const room = await Room.findByPk(taskBody.room_id);
    if (!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");
    try {
        const task = await Task.create(taskBody);
        const newTask = await Task.findByPk(task.id, {
            include: [
                {
                    model: Room,
                    as: 'room',
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                }
            ]
        })
        const formattedData = {
            ...newTask.toJSON(),
            roomName: `Phòng ` + newTask?.room?.room_number,
            floorName: newTask?.room?.floor.name
        }

        return formattedData;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Create task is failed " + error.message)
    }

}

const getPaginatedTasks = async ({ page, size, roomId }) => {
    try {
        const offset = page * size;

        const whereClause = {};
        if (roomId) {
            whereClause.room_id = roomId;
        }

        const totalCount = await Task.count({ where: whereClause });
        const tasks = await Task.findAll({
            limit: size,
            offset,
            order: [['createdAt', 'DESC']],
            where: whereClause,
            include: [
                {
                    model: Room,
                    as: 'room',
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                }
            ]
        });
        const totalPages = Math.ceil(totalCount / size);
        const formattedData = tasks.map(task => {
            const newTask = task.toJSON();
            return {
                ...newTask,
                roomName: `Phòng ` + task.room.room_number,
                floorName: task.room.floor.name
            }

        })
        return {
            totalCount,
            totalPages,
            currentPage: page,
            pageSize: size,
            data: formattedData
        }
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get list tasks is failed " + error.message)
    }

}

const getTasksAsStepsForRoom = async (roomId, date) => {
    try {
        const roomInfo = await Room.findByPk(roomId, {
            include: [{ model: Floor, as: 'floor' }]
        });
        if (!roomInfo) throw new ApiError(StatusCodes.NOT_FOUND, "Phòng không tồn tại");

        const tasksFromDB = await Task.findAll({
            where: {
                room_id: roomId,
                due_date: date,
                order_in_process: {
                    [Sequelize.Op.not]: null
                }
            },
            order: [
                ['order_in_process', 'ASC']
            ]
        });

        if (!tasksFromDB || tasksFromDB.length === 0) {
            return {
                roomNumber: roomInfo.room_number,
                taskTitlePrefix: "Quy trình phòng",
                status: "Chưa có",
                currentDate: new Date(date).toLocaleDateString('vi-VN'),
                steps: []
            };
        }

        const formattedSteps = tasksFromDB.map(task => {
            let completedTimeValue = null;
            if (task.status === 'completed') {
                completedTimeValue = task.completed_at
                    ? new Date(task.completed_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
                    : "Hoàn thành";
            }

            return {
                name: task.title,
                completedTime: completedTimeValue,
                isCurrent: task.status === 'in_progress',
            };
        });
        let currentFound = false;
        for (let i = 0; i < formattedSteps.length; i++) {
            if (formattedSteps[i].isCurrent && !currentFound) {
                currentFound = true;
            } else {
                formattedSteps[i].isCurrent = false;
            }
        }
        if (!currentFound && formattedSteps.length > 0) {
            for (let i = 0; i < formattedSteps.length; i++) {
                if (!formattedSteps[i].completedTime) {
                    formattedSteps[i].isCurrent = true;
                    break;
                }
            }
        }
        const allStepsTrulyCompleted = formattedSteps.every(s => !!s.completedTime && s.completedTime !== "Hoàn thành");
        if (allStepsTrulyCompleted && formattedSteps.length > 0) {
            formattedSteps.forEach(s => s.isCurrent = false);
        }

        let overallProcessStatus = "Chưa làm";
        const totalTasksAsSteps = formattedSteps.length;
        if (totalTasksAsSteps > 0) {
            const completedCount = formattedSteps.filter(s => !!s.completedTime && s.completedTime !== "Hoàn thành").length;
            const inProgressActive = formattedSteps.some(s => s.isCurrent);

            if (inProgressActive) {
                overallProcessStatus = "Hoạt động";
            } else if (completedCount === totalTasksAsSteps) {
                overallProcessStatus = "Hoàn thành";
            } else if (completedCount > 0) {
                overallProcessStatus = "Hoạt động";
            }
        } else {
            overallProcessStatus = "Chưa có công việc";
        }


        return {
            roomNumber: roomInfo.room_number,
            taskTitlePrefix: "Quy trình dọn dẹp",
            status: overallProcessStatus,
            currentDate: new Date(date).toLocaleDateString('vi-VN'),
            steps: formattedSteps,
        };

    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Lỗi khi lấy các bước công việc: " + error.message);
    }
};

const getDetailedDailyTasksForRoom = async ({ roomId, date, page = 0, size = 1000 }) => {
    try {
        const roomInfo = await Room.findByPk(roomId, {
            include: [{ model: Floor, as: 'floor' }]
        });
        if (!roomInfo) throw new ApiError(StatusCodes.NOT_FOUND, "Phòng không tồn tại");

        const whereClause = {
            room_id: roomId,
            due_date: date,
            // Bạn có thể muốn loại trừ các task thuộc quy trình chính (có order_in_process) nếu chúng đã được xử lý bởi API khác
            // Hoặc lấy tất cả task của ngày đó.
            // Ví dụ: Lấy các task không thuộc quy trình chính (order_in_process là NULL)
            // order_in_process: { [Sequelize.Op.is]: null }
            // HOẶC lấy tất cả task của ngày đó cho phòng đó:
        };

        const offset = page * size;
        const { count, rows: tasksFromDB } = await Task.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: Room,
                    as: 'room',
                    attributes: ['id', 'room_number'],
                    include: [{ model: Floor, as: 'floor', attributes: ['id', 'name'] }]
                }
            ],
            order: [
                ['order_in_process', 'ASC']
            ],
            limit: size,
            offset: offset,
            distinct: true,
        });

        const totalPages = Math.ceil(count / size);

        const formattedTasks = tasksFromDB.map(taskInstance => {
            const task = taskInstance.toJSON();

            let startTimeDisplay = "00:00";
            if (task.started_at) {
                try {
                    startTimeDisplay = new Date(task.started_at).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false
                    });
                } catch (e) { }
            }

            let durationTextDisplay = `Khoảng ${task.quantity * 15} phút`;
            if (task.status === 'completed' && task.started_at && task.completed_at) {
                const diffMs = new Date(task.completed_at).getTime() - new Date(task.started_at).getTime();
                const diffMins = Math.round(diffMs / 60000);
                durationTextDisplay = `Trong ${diffMins} phút`;
            }

            return {
                id: task.id,
                startTime: startTimeDisplay,
                durationText: durationTextDisplay,
                title: task.title,
                status: task.status,
            };
        });

        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            tasks: formattedTasks,
        };

    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Lỗi khi lấy danh sách công việc chi tiết: " + error.message);
    }
};

const rolloverOrRecreateTasksForToday = async (targetDateString) => {
    try {
        const previousDay = new Date(targetDateString);
        previousDay.setDate(previousDay.getDate() - 1);
        const previousDateString = previousDay.toISOString().split('T')[0];

        const tasksFromPreviousDay = await Task.findAll({
            where: {
                due_date: previousDateString,
            },
        });

        if (!tasksFromPreviousDay || tasksFromPreviousDay.length === 0) {
            return { createdCount: 0, alreadyExistedOrSkippedCount: 0, totalProcessedFromPreviousDay: 0 };
        }

        let createdCount = 0;
        let alreadyExistedOrSkippedCount = 0;

        for (const prevTaskInstance of tasksFromPreviousDay) {
            const prevTask = prevTaskInstance.toJSON();
            const newTaskDataDefaults = {
                room_id: prevTask.room_id,
                title: prevTask.title,
                quantity: prevTask.quantity,
                notes: prevTask.notes,
                status: 'pending', // Reset status
                due_date: targetDateString, // Đặt due_date là ngày hôm nay
                order_in_process: prevTask.order_in_process,
                assigned_by_id: prevTask.assigned_by_id,
                assigned_to_id: prevTask.assigned_to_id, // Giữ lại người được giao, hoặc reset
                qr_code_identifier: prevTask.qr_code_identifier, // Cẩn thận nếu trường này là UNIQUE
                qr_code_url: prevTask.qr_code_url,
                // started_at, completed_at sẽ là null khi tạo mới
            };

            // Sử dụng findOrCreate để tránh tạo trùng nếu cron chạy lại
            const [task, created] = await Task.findOrCreate({
                where: { // Điều kiện xác định task đã tồn tại cho ngày hôm nay
                    room_id: newTaskDataDefaults.room_id,
                    due_date: newTaskDataDefaults.due_date,
                    title: newTaskDataDefaults.title,
                    order_in_process: newTaskDataDefaults.order_in_process, // Quan trọng nếu có
                },
                defaults: newTaskDataDefaults
            });
            if (created) createdCount++; else alreadyExistedOrSkippedCount++;
        }
        return { createdCount, alreadyExistedOrSkippedCount, totalProcessedFromPreviousDay: tasksFromPreviousDay.length };
    } catch (error) { /* ... */ }
};

const deleteOldTasks = async (daysToKeep = 30) => {
    try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
        const cutoffDateString = cutoffDate.toISOString().split('T')[0];

        const result = await Task.destroy({
            where: {
                due_date: { 
                    [Op.lt]: cutoffDateString
                }
            }
        });
        return { deletedCount: result };
    } catch (error) {
        throw error;
    }
};

const updateTaskStatus = async (taskId, updatePayload) => {
    const task = await Task.findByPk(taskId);
    if (!task) {
        throw new ApiError(StatusCodes.NOT_FOUND, "Công việc không tồn tại.");
    }

    const { action, newStatus } = updatePayload;
    let dataToUpdate = {};
    const now = new Date();
    let nextTaskToMakeCurrent = null;

    if (task.order_in_process && (action === 'start' || action === 'complete')) {
        const previousStepOrder = task.order_in_process - 1;
        if (previousStepOrder > 0) {
            const previousTask = await Task.findOne({
                where: {
                    room_id: task.room_id,
                    due_date: task.due_date,
                    order_in_process: previousStepOrder
                }
            });
            if (previousTask && previousTask.status !== 'completed') {
                throw new ApiError(StatusCodes.BAD_REQUEST, `Vui lòng hoàn thành bước "${previousTask.title}" trước.`);
            }
        }
    }

    if (action) {
        switch (action) {
            case 'start':
                if (task.status === 'pending') {
                    dataToUpdate.status = 'in_progress';
                    dataToUpdate.started_at = task.started_at || now;
                } else {
                    if (task.status === 'in_progress') dataToUpdate.started_at = task.started_at || now;
                }
                break;
            case 'completed':
                if (task.status === 'in_progress' || task.status === 'pending') {
                    dataToUpdate.status = 'completed';
                    dataToUpdate.completed_at = now;
                    if (!task.started_at) {
                        dataToUpdate.started_at = now;
                    }
                    if (task.order_in_process) {
                        nextTaskToMakeCurrent = await Task.findOne({
                            where: {
                                room_id: task.room_id,
                                due_date: task.due_date,
                                order_in_process: task.order_in_process + 1,
                                status: 'pending' 
                            }
                        });
                    }
                }
                break;
            case 'cancel': 
                if (task.status === 'in_progress') {
                    dataToUpdate.status = 'pending';
                    dataToUpdate.started_at = null; 
                    dataToUpdate.completed_at = null;
                } else if (task.status === 'pending') {
                    console.warn(`Task ${taskId} is already pending. Cancel action might be redundant.`);
                }
                break;
            default:
                throw new ApiError(StatusCodes.BAD_REQUEST, `Hành động '${action}' không được hỗ trợ.`);
        }
    } else if (newStatus) {
        const allowedStatuses = Task.getAttributes().status.validate.isIn.args[0];
        if (!allowedStatuses.includes(newStatus)) {
            throw new ApiError(StatusCodes.BAD_REQUEST, `Trạng thái '${newStatus}' không hợp lệ.`);
        }
        dataToUpdate.status = newStatus;
        if (newStatus === 'in_progress' && !task.started_at) dataToUpdate.started_at = now;
        if (newStatus === 'completed') {
            if (!task.started_at) dataToUpdate.started_at = now;
            if (!task.completed_at) dataToUpdate.completed_at = now;
        }
    } else {
        throw new ApiError(StatusCodes.BAD_REQUEST, "Cần cung cấp 'action' hoặc 'status' để cập nhật.");
    }

    let hasChanges = false;
    for (const key in dataToUpdate) {
        if (task[key] !== dataToUpdate[key]) {
            if (dataToUpdate[key] instanceof Date && task[key] instanceof Date) {
                if (dataToUpdate[key].getTime() !== task[key].getTime()) {
                    hasChanges = true;
                    break;
                }
            } else if (dataToUpdate[key] === null && task[key] !== null) {
                hasChanges = true;
                break;
            }
            else if (task[key] !== dataToUpdate[key]) {
                hasChanges = true;
                break;
            }
        }
    }

    if (!hasChanges && Object.keys(dataToUpdate).length > 0) { 
        const plainTask = task.toJSON();
         return {
            ...plainTask,
            roomName: task.Room ? `Phòng ${task.Room.room_number}` : (await task.getRoom())?.room_number ? `Phòng ${(await task.getRoom()).room_number}` : 'N/A',
            floorName: task.Room?.Floor ? task.Room.Floor.name : ((await task.getRoom())?.Floor) ? (await task.getRoom()).Floor.name : 'N/A',
        };
    }

    if (Object.keys(dataToUpdate).length > 0) {
        await task.update(dataToUpdate);
    }

    const updatedTaskWithDetails = await Task.findByPk(taskId, {
        include: [
            {
                model: Room,
                as: 'room',
                include: [{ model: Floor, as: 'floor' }]
            }
        ]
    });
    const plainUpdatedTask = updatedTaskWithDetails.toJSON();
    return {
        ...plainUpdatedTask,
        roomName: plainUpdatedTask.room ? `Phòng ${plainUpdatedTask.room.room_number}` : 'N/A',
        floorName: plainUpdatedTask.room && plainUpdatedTask.room.floor ? plainUpdatedTask.room.floor.name : 'N/A',
    };
};

module.exports = {
    createTask,
    getPaginatedTasks,
    getTasksAsStepsForRoom,
    getDetailedDailyTasksForRoom,
    rolloverOrRecreateTasksForToday,
    deleteOldTasks,
    updateTaskStatus,
}