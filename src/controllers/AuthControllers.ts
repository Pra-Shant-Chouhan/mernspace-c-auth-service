import type { NextFunction, Request, Response } from 'express'
import type { RegisterUserRequest } from '../types/index.ts'
import { UserService } from '../services/UserService.ts'
import type { Logger } from 'winston'
import { Roles } from '../constants/index.ts'
import createHttpError from 'http-errors'
import { validationResult } from 'express-validator'

export class AuthController {
    constructor(
        private userService: UserService,
        private logger: Logger,
    ) {}
    async register(
        req: RegisterUserRequest,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const result = validationResult(req)
            if (!result.isEmpty()) {
                return res.status(400).json({ errors: result.array() })
            }
            const { firstName, lastName, email, password } = req.body

            this.logger.debug('New request to register a user', {
                firstName,
                lastName,
                email,
                password: '******',
            })

            const user = await this.userService.create({
                firstName,
                lastName,
                email,
                password,
                role: Roles.CUSTOMER,
            })
            this.logger.info('User has been registered', { id: user.id })

            res.status(201).json({ id: user.id })
        } catch (err) {
            const error = err as Error
            this.logger.error('Error occurred while registering a user', {
                message: error.message,
                stack: error.stack,
            })
            next(err)
        }
    }
}
