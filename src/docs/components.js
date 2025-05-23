// src/docs/components.js

/**
 * @openapi
 * components:
 *   schemas:
 *     User: # Bạn cần định nghĩa schema User ở đây hoặc trong file validator
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         username:
 *           type: string
 *           example: "johndoe"
 *         fullName:
 *           type: string
 *           example: "John Doe"
 *         role:
 *           type: string
 *           enum: [staff, manager]
 *           example: "staff"
 *         phone_number:
 *           type: string
 *           nullable: true
 *           example: "0912345678"
 *         avatar_url:
 *           type: string
 *           nullable: true
 *           example: "https://example.com/avatar.jpg"
 *         employee_code:
 *           type: string
 *           nullable: true
 *           example: "EMP001"
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *         # KHÔNG BAO GỒM password_hash
 *     Error: # Một schema lỗi chung, bạn có thể tùy chỉnh
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         message:
 *           type: string
 *         code:
 *           type: integer
 *         # stack: # Không nên expose stack trong production
 *         #   type: string
 *         # errors: # Nếu có lỗi validation chi tiết
 *         #   type: array
 *         #   items:
 *         #     type: object
 *
 *   responses:
 *     Unauthorized:
 *       description: Unauthorized - Authentication token is missing, invalid, or an operation requires authentication.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error' # Tham chiếu đến schema Error chung
 *             # Hoặc định nghĩa trực tiếp:
 *             # type: object
 *             # properties:
 *             #   success:
 *             #     type: boolean
 *             #     example: false
 *             #   message:
 *             #     type: string
 *             #     example: Unauthorized
 *             #   code:
 *             #      type: integer
 *             #      example: 401
 *     BadRequest:
 *       description: Bad Request - The request was improperly formatted, contained invalid data, or a required parameter was missing.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error' # Tham chiếu đến schema Error chung
 *             # Hoặc định nghĩa trực tiếp:
 *             # type: object
 *             # properties:
 *             #   success:
 *             #     type: boolean
 *             #     example: false
 *             #   message:
 *             #     type: string
 *             #     example: Validation Error - "fieldName" is required.
 *             #   code:
 *             #      type: integer
 *             #      example: 400
 *     NotFound:
 *       description: Not Found - The requested resource could not be found.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     Forbidden:
 *       description: Forbidden - The client does not have permission to access the requested resource.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *     InternalServerError:
 *       description: Internal Server Error - Something went wrong on the server.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Error'
 *
 *   securitySchemes:
 *     bearerAuth: # Tên này phải khớp với tên bạn dùng trong 'security:' của các route
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */