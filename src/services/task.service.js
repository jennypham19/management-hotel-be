const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { Task, Room, Sequelize, Floor, GroupTask, sequelize } = require('../../models');
const { Op } = Sequelize;


const createTask = async (taskBody) => {
    const room = await Room.findByPk(taskBody.room_id);
    if (!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");
    const {
        name,
        notes, 
        quantity, 
        status, 
        due_date, 
        assigned_by_id, 
        room_id, 
        groupTask = [] // Array của { title, order_in_process, status, due_date }
    } = taskBody;
     let transaction; // khai báo bên ngoài try

    try {
        transaction = await sequelize.transaction();
        let task;
        // Kiểm tra đã trùng task trong room
        const existingGroupTask = await GroupTask.findOne({
            where: {
                room_id: taskBody.room_id,
            },
        }, { transaction })

        //Trường hợp đã tạo GroupTasks có gắn với room_id rồi và bị sinh 1 bản ghi giống thế thì kiểm tra sự tồn tại của GroupTasks và update lại GroupTasks,
        // đồng thời khi add bản ghi mới vào Tasks thì check order_in_process xem có tồn tại không, nếu có thì bắn cảnh báo
        let newQuantity;

        if(existingGroupTask){
            // 1. Lấy tất cả Tasks đã tồn tại trong GroupTask
            const existingTask = await Task.findAll({
                where:{
                    group_task_id: existingGroupTask.id,
                }
            }, { transaction })
            const existingOrders = new Set(existingTask.map(t => Number(t.order_in_process)));
            
            const newOrders = new Set();
            const duplicateOrders = [];
            for(const task of groupTask){
                const order = Number(task.order_in_process);
                if(newOrders.has(order) || existingOrders.has(order)){
                    duplicateOrders.push(order)
                }else{
                    newOrders.add(order)
                }
            }

            if (duplicateOrders.length > 0) {
                throw new ApiError(StatusCodes.BAD_REQUEST, `Đã bị trùng số thứ tự: ${[...new Set(duplicateOrders)].join(", ")}, phòng ${room.room_number}`);
            }
            newQuantity = existingTask.length + groupTask.length;


        // Tiếp tục logic tạo mới hoặc update

            // update GroupTasks
            await existingGroupTask.update({
                name,
                notes,
                quantity: newQuantity,
                status,
                due_date,
                assigned_by_id,
                room_id,
            }, { transaction });

            const itemsToInsert = groupTask.map(item => ({
                ...item,
                group_task_id: existingGroupTask.id
            }));
            await Task.bulkCreate(itemsToInsert, { transaction });

            task = existingGroupTask;
        }else{
            // 1. Tạo 1 groupTask mới
            const createdTask = await GroupTask.create({
                name,
                notes,
                quantity,
                status,
                due_date,
                assigned_by_id,
                room_id,
            },{ transaction });

            // 2. Tạo các task item
            if(Array.isArray(groupTask) && groupTask.length > 0){
                const itemsToInsert = groupTask.map(item => ({
                    ...item,
                    group_task_id: createdTask.id
                }))
                await Task.bulkCreate(itemsToInsert, { transaction });
            }

            task = createdTask;
        }

        //3. Lấy data trả về lại response
        const newTask = await GroupTask.findByPk(task.id, {
            include: [
                {
                    model: Room,
                    as: 'groupTaskByRoom',
                    attributes: ['room_number'],
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                },
                {
                    model: Task,
                    as:'groupTask',

                }
            ],
            order: [
                ['groupTaskByRoom','room_number', 'ASC'],
            ],
            transaction
        })

        const formattedTasks = {
            ...newTask.toJSON(),
            roomName: `Phòng ` + newTask.groupTaskByRoom.room_number,
            floorName: newTask.groupTaskByRoom.floor.name,
            floor_id: newTask.groupTaskByRoom.floor.id,
            room: undefined
        }
        
        await transaction.commit();
        return formattedTasks;
    } catch (error) {
        if (transaction) await transaction.rollback();

        if (error.name === 'SequelizeValidationError') {
            console.log('Validation errors:', error.errors);
        }
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Created task is failed " + error.message)
    }

}

const updateTask = async(taskId, taskBody) => {
    const room = await Room.findByPk(taskBody.room_id);
    if (!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");


    const {
        name,
        notes, 
        quantity, 
        status, 
        due_date, 
        assigned_by_id, 
        room_id, 
        groupTask = [] // Array của { title, order_in_process, status, due_date }
    } = taskBody;

    let transaction; // khai báo bên ngoài try
    
    try {
        transaction = await sequelize.transaction();
        const groupTaskUpdate = await GroupTask.findByPk(taskId, { transaction });
        if(!groupTaskUpdate) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại công việc chính");
        // Trường hợp chỉ cập nhật các trường trong GroupTask, không sửa các trường trong Task
        if(Array.isArray(groupTask) && groupTask.length === 0){
            await groupTaskUpdate.update({
                name,
                notes, 
                quantity, 
                status, 
                due_date, 
                assigned_by_id, 
                room_id, 
            }, { transaction })
        }else{
            //Trường hợp thay đổi STT hoặc để nguyên STT và thêm bản ghi mới
            // Lấy dánh sách Task hiện tại trong DB
            const existingTasks = await Task.findAll({
                where: { group_task_id: groupTaskUpdate.id },
                transaction,
            });

            //Tách Task cũ (có id) và Task mới (không có id)
            const existingTaskUpdate = groupTask.filter(el => el.id);
            const newTasks = groupTask.filter(el =>  !el.id);
            

            //Kiểm tra trùng order_in_process
            const finalOrdersSet  = new Set();
            const duplicateOrders = [];

            //Từ task chưa bị sửa hoặc đã sửa order_in_process
            existingTasks.forEach(task => {
                const updated = existingTaskUpdate.find(t => t.id === task.id);
                const finalOrder = updated ? Number(updated.order_in_process) : Number(task.order_in_process);
                if(finalOrdersSet.has(finalOrder)){
                    duplicateOrders.push(finalOrder)
                }else{
                    finalOrdersSet.add(finalOrder)
                }
            })

            // Cập nhật GroupTask và Task đã tồn tại
            await groupTaskUpdate.update({
                name,
                notes,
                quantity,
                status,
                due_date,
                assigned_by_id,
                room_id
            }, { transaction });

            for(const task of existingTaskUpdate){
                await Task.update(
                    {
                        title: task.title,
                        status: task.status,
                        due_date: task.due_date,
                        order_in_process: task.order_in_process,
                        group_task_id: task.group_task_id
                    },
                    {
                        where: {id: task.id},
                        transaction 
                    },
                )
            }
            // Cập nhật GroupTask và Task đã tồn tại


            //Từ Task mới thêm
            for(const task of newTasks){
                const order = Number(task.order_in_process);
                if(finalOrdersSet.has(order)){
                    duplicateOrders.push(order);
                }else{
                    finalOrdersSet.add(order);
                }
            }

            if (duplicateOrders.length > 0) {
                throw new ApiError(
                    StatusCodes.BAD_REQUEST,
                    `Trùng số thứ tự: ${[...new Set(duplicateOrders)].join(", ")}, phòng ${room.room_number}`
                );
            }

            //TH thêm các task mới
            if (newTasks.length > 0) {
                const taskItems = newTasks.map(item => ({
                    ...item,
                    group_task_id: groupTaskUpdate.id,
                }));
                await Task.bulkCreate(taskItems, { transaction });
            }

            // Tính lại quantity
            const newQuantity = await Task.findAll({
                where: { group_task_id: groupTaskUpdate.id },
                transaction
            });

            await groupTaskUpdate.update({
                name,
                notes,
                quantity: newQuantity.length,
                status,
                due_date,
                assigned_by_id,
                room_id
            }, { transaction });
       
            // add thêm Task con nếu thêm mới trong update
            // if (Array.isArray(groupTask) && groupTask.length > 0) {
            //     const taskItems = groupTask.map((item) => ({
            //         ...item,
            //         group_task_id: groupTaskUpdate.id,
            //     }));
            //     await Task.bulkCreate(taskItems, { transaction });
            // }
        }

       

        //3. Lấy data trả về lại response
        const newTask = await GroupTask.findByPk(groupTaskUpdate.id, {
            include: [
                {
                    model: Room,
                    as: 'groupTaskByRoom',
                    attributes: ['room_number'],
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                },
                {
                    model: Task,
                    as:'groupTask',

                }
            ],
            order: [
                ['groupTaskByRoom','room_number', 'ASC'],
            ],
            transaction
        })
        const formatted = {
            ...newTask.toJSON(),
            roomName: `Phòng ${newTask.groupTaskByRoom.room_number}`,
            floorName: newTask.groupTaskByRoom.floor.name,
            floor_id: newTask.groupTaskByRoom.floor.id,
            room: undefined,
        };
        await transaction.commit();
        return formatted;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Updated task is failed " + error.message)
    }

}

const getPaginatedListGroupTask = async ({ page, size }) => {
    try {
        const offset = page * size;

        const totalCount = await GroupTask.count();
        const tasks = await GroupTask.findAll({
            limit: size,
            offset,
            include: [
                {
                    model: Room,
                    as: 'groupTaskByRoom',
                    attributes: ['room_number'],
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                },
            ],
            order: [
                ['groupTaskByRoom', 'room_number', 'ASC']
            ]
        });
        const totalPages = Math.ceil(totalCount / size);
        const formattedData = tasks.map(task => {
            const newTask = task.toJSON();
            return {
                ...newTask,
                roomName: `Phòng ` + task.groupTaskByRoom.room_number,
                floorName: task.groupTaskByRoom.floor.name,
                room: undefined,
                groupTaskByRoom:undefined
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

const getPaginatedTasksByGroupTask = async ({ page, size, groupTaskId, date }) => {
    try {
        const offset = page * size;

        const whereClause = {
            group_task_id : groupTaskId,
            due_date : date
        };

        const totalCount = await Task.count({ where: whereClause });
        const tasks = await Task.findAll({
            limit: size,
            offset,
            where: whereClause,
            include: [
                {
                    model: GroupTask,
                    as: 'groupTask',
                }
            ],
            order: [
                ['order_in_process', 'ASC']
            ]
        });
        const totalPages = Math.ceil(totalCount / size);
        const formattedData = tasks.map(task => {
            const newTask = task.toJSON();
            return {
                ...newTask,
                groupTask: undefined,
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

const getDetailTask = async(taskId) => {
    try {
        const task = await GroupTask.findByPk(taskId,{
            include: [
                {
                    model: Room,
                    as: 'groupTaskByRoom',
                    attributes: ['room_number'],
                    include: [
                        {
                            model: Floor,
                            as: 'floor'
                        }
                    ]
                },
                {
                    model: Task,
                    as:'groupTask',

                }
            ],
            order: [
                ['groupTask','order_in_process', 'ASC'],
            ]
        });
        
        const newTask = task.toJSON();

        const formattedTasks = {
            ...newTask,
            roomName: `Phòng ` + task.groupTaskByRoom.room_number,
            floorName: task.groupTaskByRoom.floor.name,
            floor_id: task.groupTaskByRoom.floor.id,
            room: undefined
        }
        return formattedTasks;
    } catch (error) {
        if(error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Lấy chi tiết danh sách công việc thất bại "+ error.message)
    }
}

const getTasksAsStepsForRoom = async (roomId, date) => {
    try {
        const roomInfo = await Room.findByPk(roomId, {
            include: [{ model: Floor, as: 'floor' }]
        });
        if (!roomInfo) throw new ApiError(StatusCodes.NOT_FOUND, "Phòng không tồn tại");

        const tasksFromDB = await GroupTask.findOne({
            where: {
                room_id: roomId,
                due_date: date,
            },
            include: [{ model: Task, as: 'groupTask'}],
            order: [
                ['groupTask','order_in_process', 'ASC']
            ]
        });
        
        if (!tasksFromDB || !tasksFromDB.groupTask || tasksFromDB.groupTask.length === 0) {
            return {
                roomNumber: roomInfo.room_number,
                taskTitlePrefix: "Quy trình phòng",
                status: "Chưa có",
                currentDate: new Date(date).toLocaleDateString('vi-VN'),
                steps: []
            };
        }
        
        const formattedSteps = tasksFromDB.groupTask.map(task => {
            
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
            groupTaskName: tasksFromDB.name,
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
            include: [
                {
                    model: GroupTask,
                    as:'groupTask',
                    where: whereClause,
                    include:[
                        {
                            model: Room,
                            as: 'groupTaskByRoom',
                            attributes: ['id', 'room_number'],
                            include: [{ model: Floor, as: 'floor', attributes: ['id', 'name'] }]
                        }
                    ]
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

            let durationTextDisplay = `Khoảng ${2 * 15} phút`;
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
    const transaction = await sequelize.transaction();
    try {
        const previousDay = new Date(targetDateString);
        previousDay.setDate(previousDay.getDate() - 1);
        const previousDateString = previousDay.toISOString().split('T')[0];
        
        //Lấy GroupTask + Task của ngày hôm trước
        const groupTasksFromPreviousDay  = await GroupTask.findAll({
            where: {
                due_date: previousDateString,
            },
            include: [{ model: Task, as: 'groupTask' }],
            transaction,
        })
        if (!groupTasksFromPreviousDay || groupTasksFromPreviousDay.length === 0) {
            await transaction.commit();
            return { createdCount: 0, alreadyExistedOrSkippedCount: 0, totalProcessedFromPreviousDay: 0 };
        }

        let createdCount = 0;
        let alreadyExistedOrSkippedCount = 0;


        for(const prevGroupTaskInstance  of groupTasksFromPreviousDay){
            const prevGroupTask = prevGroupTaskInstance.toJSON();
            const newGroupTaskDataDefaults = {
                room_id: prevGroupTask.room_id,
                assigned_by_id: prevGroupTask.assigned_by_id,
                name: prevGroupTask.name,
                quantity: prevGroupTask.quantity,
                notes: prevGroupTask.notes,
                status: 'pending', //reset status
                qr_code_url: null,
                assigned_to_id: null,
                due_date: targetDateString, // đặt due_date là ngày hôm nay
            };

            const [groupTask, groupCreated] = await GroupTask.findOrCreate({
                where:{
                    room_id: newGroupTaskDataDefaults.room_id,
                    due_date: targetDateString,
                    name: newGroupTaskDataDefaults.name
                },
                defaults: newGroupTaskDataDefaults,
                transaction,
            });

            if(groupCreated) createdCount++;
            else alreadyExistedOrSkippedCount++;

            // Sao chép Task nếu chưa có (dựa vào title, order, group_task_id, due_date)
            for (const prevTaskInstance  of prevGroupTaskInstance.groupTask) {
                const prevTask  = prevTaskInstance .toJSON();
                const newTaskDataDefaults = {
                    title: prevTask.title,
                    group_task_id: groupTask.id,
                    status: 'pending', // Reset status
                    due_date: targetDateString, // Đặt due_date là ngày hôm nay
                    order_in_process: prevTask.order_in_process,
                    // started_at, completed_at sẽ là null khi tạo mới
                };
            
                // Sử dụng findOrCreate để tránh tạo trùng nếu cron chạy lại
                const [task, created] = await Task.findOrCreate({
                    where: { // Điều kiện xác định task đã tồn tại cho ngày hôm nay
                        group_task_id: newTaskDataDefaults.group_task_id,
                        due_date: newTaskDataDefaults.due_date,
                        title: newTaskDataDefaults.title,
                        order_in_process: newTaskDataDefaults.order_in_process,
                    },
                    defaults: newTaskDataDefaults,
                    transaction,
                });
                if (created) createdCount++;
                else alreadyExistedOrSkippedCount++;

            }
        }
        await transaction.commit();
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
    const groupTask = await GroupTask.findByPk(task.group_task_id)
    if (!groupTask) {
        throw new ApiError(StatusCodes.NOT_FOUND, "Nhóm công việc không tồn tại.");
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
                    due_date: task.due_date,
                    order_in_process: previousStepOrder
                },
                include: [
                    {
                    model: GroupTask,
                        as:'groupTask',
                        where: {
                            room_id: groupTask.room_id,
                            due_date: groupTask.due_date,
                        },
                    }
                ],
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
                                due_date: task.due_date,
                                order_in_process: task.order_in_process + 1,
                                status: 'pending' 
                            },
                            include: [
                                {
                                model: GroupTask,
                                    as:'groupTask',
                                    where: {
                                        room_id: groupTask.room_id,
                                        due_date: groupTask.due_date,
                                    },
                                }
                            ],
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
    getPaginatedListGroupTask,
    getTasksAsStepsForRoom,
    getDetailedDailyTasksForRoom,
    rolloverOrRecreateTasksForToday,
    deleteOldTasks,
    updateTaskStatus,
    getDetailTask,
    getPaginatedTasksByGroupTask,
    updateTask
}