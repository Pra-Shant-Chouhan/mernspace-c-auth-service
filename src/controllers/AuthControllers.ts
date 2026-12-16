import type { NextFunction, Request, Response } from 'express'
import type { RegisterUserRequest } from '../types/index.ts'
import { UserService } from '../services/UserService.ts'
import type { Logger } from 'winston'
import { Roles } from '../constants/index.ts'
import createHttpError from 'http-errors'
import { validationResult } from 'express-validator'
import { Config } from '../config/index.ts'
import { sign } from 'jsonwebtoken'
import fs from 'fs'
import path from 'path'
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
            let privateKey: Buffer | string
            try {
                privateKey = fs.readFileSync(
                    path.join(process.cwd(), 'certs', 'private.pem'),
                    'utf8',
                )
            } catch (err) {
                this.logger.error('Error reading private key', { error: err })
                return next(createHttpError(500, 'Internal Server Error'))
            }
            const payload = {
                sub: String(user.id),
                role: user.role,
            }
            const accessToken = sign(payload, privateKey, {
                expiresIn: '1 hour',
                algorithm: 'RS256',
                issuer: 'auth-service',
            })
            const refreshToken = sign(payload, Config.REFRESH_TOKEN_SECRET!, {
                expiresIn: '7 d',
                algorithm: 'RS256',
                issuer: 'auth-service',
            })
            // const accessToken = await this.userService.generateAccessToken(user)
            // const refreshToken = await this.userService.generateRefreshToken(user)
            res.cookie('accessToken', accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 15 * 60 * 1000, // 15 minutes
            })
            res.cookie('refreshToken', refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            })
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
