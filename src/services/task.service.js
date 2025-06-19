const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { Task, Room, Sequelize, Floor, GroupTask,User, sequelize } = require('../../models');
const logger = require('../config/logger');
const grouptask = require('../../models/grouptask');
const { Op } = Sequelize;
const { sendMessageToRoom } = require('../websocket');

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

            //Tách ID từ client gửi lên
            const incomingTaskIds = new Set(groupTask.filter((t) => t.id).map((el) => Number(el.id)))
            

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

            //TH xóa các Task không còn trong danh sách mới
            const tasksDelete = existingTasks.filter((t) => !incomingTaskIds.has(t.id));
            if(tasksDelete.length > 0){
                const deleteIds = tasksDelete.map((t) => t.id);
                await Task.destroy({
                    where: { id: deleteIds },
                    transaction,
                })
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

const getPaginatedListGroupTask = async ({ page, size, date }) => {
    try {
        const offset = page * size;

        const whereClause = {
            due_date : date
        };
        const totalCount = await GroupTask.count();
        const tasks = await GroupTask.findAll({
            limit: size,
            offset,
            where: whereClause,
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
                    model: User,
                    as: 'assignedTo'
                }
            ],
            order: [
                ['groupTaskByRoom', 'room_number', 'ASC']
            ]
        });
        const totalPages = Math.ceil(totalCount / size);
        const formattedData = tasks.map(task => {
            const newTask = task.toJSON();
            if(task.assignedTo?.id){
                return {
                    ...newTask,
                    roomName: `Phòng ` + task.groupTaskByRoom.room_number,
                    floorName: task.groupTaskByRoom.floor.name,
                    room: undefined,
                    groupTaskByRoom:undefined,
                    staffName: task.assignedTo.full_name,
                    assignedTo: undefined
                }
            }
            return {
                ...newTask,
                roomName: `Phòng ` + task.groupTaskByRoom.room_number,
                floorName: task.groupTaskByRoom.floor.name,
                room: undefined,
                groupTaskByRoom:undefined,
                assignedTo: undefined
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
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get list group tasks is failed " + error.message)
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

const getPaginatedListTaskByGroupTaskAndRoomPerformedStaff = async({ page, size, roomId, date, staffId}) => {
    try {
        let roomInfo = null;
        if(roomId){
            roomInfo = await Room.findByPk(roomId, {
                include: [{ model: Floor, as: 'floor' }]
            });
            if(!roomInfo) throw new ApiError(StatusCodes.NOT_FOUND, "Phòng không tồn tại");
        }
        
        const whereClause = {
            due_date: date,
        }

        if(roomId) {
            whereClause.room_id = roomId
        }

        const offset = page * size;

        // Đếm thủ công số lượng task thỏa mãn điều kiện
        const count = await Task.count({
            include: [
                {
                    model: GroupTask,
                    as: 'groupTask',
                    where: whereClause,
                    include:[
                        {
                            model: Room,
                            as: 'groupTaskByRoom',
                            attributes: ['id', 'room_number'],
                            include: [{ model: Floor, as: 'floor', attributes: ['id', 'name'] }]
                        },
                        {
                            model: User,
                            as:'assignedTo',
                            where:{
                                id: staffId
                            }
                        },
                        {
                            model: User,
                            as: 'assignedBy',
                        }
                    ]
                }
            ],
            distinct: true,
        });

        const tasks = await Task.findAll({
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
                        },
                        {
                            model: User,
                            as:'assignedTo',
                            where:{
                                id: staffId
                            }
                        },
                        {
                            model: User,
                            as: 'assignedBy',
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

        const formattedTasks = tasks.map(taskInstance => {
            const task = taskInstance.toJSON();
            return {
                id: task.id,
                title: task.title,
                floorName: task.groupTask.groupTaskByRoom.floor.name,
                roomName: `Phòng ${task.groupTask.groupTaskByRoom.room_number}`,
                due_date: task.due_date,
                status: task.status,
                started_at: task.started_at,
                completed_at: task.completed_at,
                room_id: task.groupTask.groupTaskByRoom.id,
                is_reported: task.is_reported,
                createdPeople: task.groupTask.assignedBy.full_name,
                createdPeopleRole: task.groupTask.assignedBy.role
            }
        })
        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            tasks: formattedTasks,
        }
    }catch(error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get list task is failed " + error.message)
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
            isCheckout: tasksFromDB.is_checkout,
            taskTitlePrefix: "Quy trình dọn dẹp",
            status: overallProcessStatus,
            currentDate: new Date(date).toLocaleDateString('vi-VN'),
            steps: formattedSteps,
            startedAt: tasksFromDB.started_at,
            completedAt: tasksFromDB.completed_at,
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

const updateTaskStatus = async (childTaskId, updatePayload) => {
    const transaction = await sequelize.transaction();
    let successfullyCommitted = false;

    try {
        const { action, userId } = updatePayload; // `userId` của người thực hiện hành động
        const now = new Date();

        // 1. Lấy Task con (bước) và GroupTask cha của nó
        const childTaskToUpdate = await Task.findByPk(childTaskId, {
            include: [{
                model: GroupTask,
                as: 'groupTask', // Phải khớp với alias trong Task.associate
                required: true,  // Task con phải thuộc một GroupTask
                include: [
                    { model: Room, as: 'groupTaskByRoom', include: [{ model: Floor, as: 'floor' }] },
                    { model: User, as: 'assignedTo', attributes: ['id', 'full_name', 'email'] }
                ]
            }],
            transaction
        });

        if (!childTaskToUpdate) {
            throw new ApiError(StatusCodes.NOT_FOUND, `Công việc (bước) với ID ${childTaskId} không tồn tại.`);
        }
        if (!childTaskToUpdate.groupTask) { // Trường hợp hiếm nếu include lỗi
            throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Công việc này không liên kết với nhóm công việc nào.");
        }

        const groupTaskInstance = childTaskToUpdate.groupTask;

        // 2. KIỂM TRA ĐIỀU KIỆN THỨ TỰ (NẾU TASK CON CÓ order_in_process)
        if (typeof childTaskToUpdate.order_in_process === 'number' && (action === 'start' || action === 'completed')) {
            const previousStepOrder = childTaskToUpdate.order_in_process - 1;
            if (previousStepOrder > 0) {
                const previousChildTask = await Task.findOne({
                    where: {
                        group_task_id: groupTaskInstance.id,
                        order_in_process: previousStepOrder,
                        due_date: childTaskToUpdate.due_date
                    },
                    transaction
                });
                if (previousChildTask && previousChildTask.status !== 'completed') {
                    throw new ApiError(StatusCodes.BAD_REQUEST, `Vui lòng hoàn thành bước "${previousChildTask.title}" trước khi thực hiện bước "${childTaskToUpdate.title}".`);
                }
            }
        }

        // 3. XỬ LÝ ACTION VÀ CHUẨN BỊ DỮ LIỆU CẬP NHẬT CHO TASK CON
        let dataToUpdateForChildTask = {};
        let nextChildTaskToStart = null;

        switch (action) {
            case 'start':
                if (['pending', 'waiting'].includes(childTaskToUpdate.status)) {
                    dataToUpdateForChildTask.status = 'in_progress';
                    dataToUpdateForChildTask.started_at = childTaskToUpdate.started_at || now;
                } else if (childTaskToUpdate.status === 'completed') { 
                    dataToUpdateForChildTask.status = 'in_progress';
                    dataToUpdateForChildTask.started_at = now;
                    dataToUpdateForChildTask.completed_at = null;
                } else if (childTaskToUpdate.status === 'in_progress') {
                    logger.warn(`[TASK_SERVICE] Task ${childTaskId} is already 'in_progress'. 'start' action called.`);
                } else {
                    throw new ApiError(StatusCodes.BAD_REQUEST, `Không thể bắt đầu công việc với trạng thái hiện tại: ${childTaskToUpdate.status}.`);
                }
                break;
            case 'completed':
                if (['in_progress', 'pending'].includes(childTaskToUpdate.status)) {
                    dataToUpdateForChildTask.status = 'completed';
                    dataToUpdateForChildTask.completed_at = now;
                    if (!childTaskToUpdate.started_at) dataToUpdateForChildTask.started_at = now;

                    if (typeof childTaskToUpdate.order_in_process === 'number') {
                        nextChildTaskToStart = await Task.findOne({
                            where: {
                                group_task_id: groupTaskInstance.id,
                                order_in_process: childTaskToUpdate.order_in_process + 1,
                                status: 'pending',
                                due_date: childTaskToUpdate.due_date
                            },
                            transaction
                        });
                    }
                } else if (childTaskToUpdate.status === 'completed') {
                    logger.warn(`[TASK_SERVICE] Task ${childTaskId} is already 'completed'. 'complete' action ignored.`);
                } else {
                    throw new ApiError(StatusCodes.BAD_REQUEST, `Không thể hoàn thành công việc với trạng thái hiện tại: ${childTaskToUpdate.status}.`);
                }
                break;
            case 'cancel':
                if (['in_progress', 'waiting'].includes(childTaskToUpdate.status)) {
                    dataToUpdateForChildTask.status = 'pending';
                    dataToUpdateForChildTask.started_at = null;
                    dataToUpdateForChildTask.completed_at = null;
                } else if (childTaskToUpdate.status === 'pending') {
                    logger.warn(`[TASK_SERVICE] Task ${childTaskId} is already 'pending'. 'cancel' action might be redundant.`);
                }
                break;
            default:
                throw new ApiError(StatusCodes.BAD_REQUEST, `Hành động '${action}' không được hỗ trợ.`);
        }

        // 4. CẬP NHẬT TASK CON NẾU CÓ THAY ĐỔI
        if (Object.keys(dataToUpdateForChildTask).length > 0) {
            await childTaskToUpdate.update(dataToUpdateForChildTask, { transaction });
        }

        // 5. CẬP NHẬT GROUPTASK CHA (status, assigned_to_id, started_at, completed_at)
        let dataToUpdateForGroupTask = {};
        if (userId) {
            dataToUpdateForGroupTask.assigned_to_id = userId;
        }

        const allChildTasksOfGroup = await Task.findAll({
            where: { group_task_id: groupTaskInstance.id, due_date: groupTaskInstance.due_date },
            attributes: ['status'],
            transaction
        });

        if (allChildTasksOfGroup.length > 0) {
            const allCompleted = allChildTasksOfGroup.every(ct => ct.status === 'completed');
            const anyInProgress = allChildTasksOfGroup.some(ct => ct.status === 'in_progress');
            const anyStarted = allChildTasksOfGroup.some(ct => ct.status === 'in_progress' || ct.status === 'completed');

            if (allCompleted) {
                dataToUpdateForGroupTask.status = 'completed';
                if (!groupTaskInstance.completed_at) dataToUpdateForGroupTask.completed_at = now; 
                if (!groupTaskInstance.started_at) dataToUpdateForGroupTask.started_at = now;
            } else if (anyInProgress || anyStarted) { 
                if (groupTaskInstance.status !== 'completed') { 
                    dataToUpdateForGroupTask.status = 'in_progress';
                }
                if (!groupTaskInstance.started_at) dataToUpdateForGroupTask.started_at = now;
            } else { // Tất cả là pending hoặc cancelled
                if (groupTaskInstance.status !== 'completed') {
                    dataToUpdateForGroupTask.status = 'pending';
                }
            }
        } else { // Không có task con nào, GroupTask nên là pending
            dataToUpdateForGroupTask.status = 'pending';
            dataToUpdateForGroupTask.started_at = null;
            dataToUpdateForGroupTask.completed_at = null;
        }

        if (Object.keys(dataToUpdateForGroupTask).length > 0) {
            await groupTaskInstance.update(dataToUpdateForGroupTask, { transaction });
        }

        // 6. (TÙY CHỌN) TỰ ĐỘNG START TASK CON TIẾP THEO
        if (nextChildTaskToStart && nextChildTaskToStart.status === 'pending') {
            await nextChildTaskToStart.update({ status: 'in_progress', started_at: now }, { transaction });
            logger.info(`[TASK_SERVICE] Next Task ${nextChildTaskToStart.id} automatically set to in_progress.`);
        }

        await transaction.commit();
        successfullyCommitted = true;

        // 7. TRẢ VỀ TASK CON ĐÃ CẬP NHẬT (với thông tin đầy đủ từ DB sau commit)
        const finalResultTask = await Task.findByPk(childTaskId, {
            include: [
                {
                    model: GroupTask,
                    as: 'groupTask',
                    include: [
                        { model: Room, as: 'groupTaskByRoom', include: [{ model: Floor, as: 'floor' }] },
                        { model: User, as: 'assignedTo', attributes: ['id', 'full_name', 'email'] }
                    ]
                }
            ]
        });

        if (!finalResultTask) {
            logger.error(`[CRITICAL_ERROR_AFTER_COMMIT] Task ${childTaskId} was updated and committed, but could not be refetched.`);
            throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Lỗi nghiêm trọng: Không thể truy xuất dữ liệu sau khi cập nhật.");
        }

        const roomId = finalResultTask.groupTask?.groupTaskByRoom?.id;
        if (roomId) {
            logger.info(`[updateTaskStatus] Task update successful. Sending WebSocket signals to room ${roomId}...`);
            
            const refreshMessage = {
                action: 'REFRESH_DATA',
                targetRoomId: String(roomId)
            };
            sendMessageToRoom(String(roomId), refreshMessage);
        }

        const plainTask = finalResultTask.toJSON();
        let startTimeDisplay = "00:00";
        if (plainTask.started_at) {
            try { startTimeDisplay = new Date(plainTask.started_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) {}
        }
        // Giả sử Task con không có 'quantity', lấy từ GroupTask nếu cần cho durationText
        const taskQuantity = plainTask.quantity || plainTask.groupTask?.quantity || 1;
        let durationTextDisplay = `Khoảng ${taskQuantity * 15} phút`;
        if (plainTask.status === 'completed' && plainTask.started_at && plainTask.completed_at) {
            const diffMs = new Date(plainTask.completed_at).getTime() - new Date(plainTask.started_at).getTime();
            if (diffMs >= 0) {
                const diffMins = Math.round(diffMs / 60000);
                durationTextDisplay = `Trong ${diffMins} phút`;
            } else { durationTextDisplay = "N/A"; }
        }

        return {
            id: plainTask.id,
            title: plainTask.title,
            status: plainTask.status,
            startTime: startTimeDisplay,
            durationText: durationTextDisplay,
            order_in_process: plainTask.order_in_process,
            groupTaskId: plainTask.groupTask?.id,
            groupTaskName: plainTask.groupTask?.name,
            groupTaskStatus: plainTask.groupTask?.status,
            roomId: plainTask.groupTask?.groupTaskByRoom?.id,
            roomNumber: plainTask.groupTask?.groupTaskByRoom?.room_number,
            floorName: plainTask.groupTask?.groupTaskByRoom?.floor?.name,
            assignedTo: plainTask.groupTask?.assignedToUser?.fullName || null,
        };

    } catch (error) {
        if (transaction && !successfullyCommitted && !transaction.finished && transaction.connection) {
            try {
                await transaction.rollback();
                logger.info(`[TRANSACTION] Rolled back transaction for updateTaskStatus on childTask ${childTaskId}.`);
            } catch (rollbackError) {
                logger.error(`[TRANSACTION] Error rolling back transaction for childTask ${childTaskId}:`, rollbackError);
            }
        }
        logger.error(`[TASK_SERVICE_UPDATE_STATUS] Error for childTask ${childTaskId}:`, error.message, error.stack);
        if (error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, `Lỗi khi cập nhật trạng thái công việc: ${error.message}`);
    }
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
    updateTask,
    getPaginatedListTaskByGroupTaskAndRoomPerformedStaff
}