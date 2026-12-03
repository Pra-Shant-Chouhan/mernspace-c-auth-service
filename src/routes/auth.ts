import express from 'express'
import { AuthController } from '../controllers/AuthControllers.ts'
import { UserService } from '../services/UserService.ts'
import { AppDataSource } from '../config/data-source.ts'
import { User } from '../entities/User.ts'
import logger from '../config/logger.ts'
import { body } from 'express-validator'
import registerValidator from '../validators/register-validator.ts'
import type { Request, Response, NextFunction } from 'express'
const router = express.Router()

const userRepository = AppDataSource.getRepository(User)
const userService = new UserService(userRepository)
const authController = new AuthController(userService, logger)

router.post(
    '/register',
    registerValidator,
    (req: Request, res: Response, next: NextFunction) =>
        authController.register(req, res, next),
)

export default router
