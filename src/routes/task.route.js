const express = require('express');
const validate = require('../middlewares/validate');
const taskValidation = require('../validators/task.validator');
const taskController = require('../controllers/task.controller');

const router = express.Router();
/**
 * @openapi
 * /tasks/create-task:
 *   post:
 *     summary: create task
 *     tags: [Task]
 *     security:
 *       - bearerAuth: [] # Yêu cầu xác thực Bearer (JWT) qua access token
 *     requestBody:
 *         required: true,
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateTaskInput'
 *     responses:
 *       "200":
 *         description: Created
 *         content:
 *           application/json:
 *             schema:
 *               type: object # Hoặc tham chiếu đến schema Floor nếu response data chỉ là floor object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: List floors fetched successfully
 *                 data:
 *                   type: object
 *                   properties:
 *                      $ref: '#/components/schemas/Task'
 *                      
 *       '400':
 *        description: Invalid input
 *       '500':
 *        description: Internal server error
 */
router.post('/create-task', validate(taskValidation.createTask), taskController.createTask);

/**
 * @openapi
 * /tasks/list-task:
 *   get:
 *     summary: Get list task have pagination with room and floor
 *     tags: [Task]
 *     security:
 *       - bearerAuth: [] # Yêu cầu xác thực Bearer (JWT) qua access token
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: page (default 0)
 *       - in: query
 *         name: size
 *         schema:
 *            type: integer
 *         description: size (default 10)
 *     responses:
 *       "200":
 *         description: Successful operation. Returns list task with pagination.
 *         content:
 *           application/json:
 *             schema:
 *               type: object # Hoặc tham chiếu đến schema Floor nếu response data chỉ là floor object
 *               properties:
 *                 totalCount:
 *                   type: integer
 *                 totalPages:
 *                   type: integer
 *                 currentPage:
 *                   type: integer
 *                 pageSize:
 *                   type: integer
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: List floors fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       title:
 *                         type: string
 *                       status:
 *                         type: string
 *                       room:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                           room_number:
 *                             type: string
 *                           floor:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: integer
 *                               name:
 *                                 type: string
 *       "401":
 *         $ref: '#/components/responses/Unauthorized' # Tham chiếu đến response lỗi chung
 */
router.put('/:groupTaskId/update-task', validate(taskValidation.updateTask), taskController.updateTask);

router.get('/list-group-task',  taskController.getListGroupTask);

router.get('/list-task-by-group-task',  taskController.getTasksByGroupTask);

router.get('/list-task-performed-staff', taskController.getListTaskByGroupTaskAndRoomPerformedStaff);

router.get('/get-detail-task', taskController.getDetailTask);

router.get('/rooms/:roomId/process-steps', taskController.getRoomProcessSteps);

router.get('/rooms/:roomId/detailed-daily-tasks', taskController.getDetailedDailyTasks);

router.post('/admin/trigger-rollover', taskController.runRolloverTasks);
router.post('/admin/trigger-delete-old', taskController.runDeleteOldTasks);

router.patch('/:taskId/status', taskController.updateTaskStatus);

router.get('/list-task-and-room-performed-staff', taskController.getTasksAndRoomPerformedStaff);

router.post('/generate-link', taskController.generateLink);
router.delete('/delete-task/:id', validate(taskValidation.deleteTask), taskController.deleteTask)

module.exports = router;