import { Repository } from 'typeorm'
import type { UserData } from '../types/index.ts'
import type { User } from '../entities/User.ts'
import { Roles } from '../constants/index.ts'
import bcrypt from 'bcrypt'
import createHttpError from 'http-errors'

export class UserService {
    constructor(private userRepository: Repository<User>) {}

    async create({ firstName, lastName, email, password }: UserData) {
        // const existingUser = await this.userRepository.findOne({
        //     where: { email },
        // })
        // if (existingUser) {
        //     const err = createHttpError(400, 'Email already exists!')
        //     throw err
        // }

        const saltRounds = 10
        const hashedPassword = await bcrypt.hash(password, saltRounds)
        try {
            return this.userRepository.save({
                firstName,
                lastName,
                email,
                password: hashedPassword,
                role: Roles.CUSTOMER,
            })
        } catch (err) {
            const error = createHttpError(
                500,
                'Failed to store the data in the database',
                // message: err.message
            )
            throw error
        }
    }
}
