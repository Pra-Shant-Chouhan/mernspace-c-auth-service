import request from 'supertest'
import {
    afterAll,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
} from '@jest/globals'
import app from '../../src/app.ts'
import { DataSource } from 'typeorm'
import { AppDataSource } from '../../src/config/data-source.ts'
import { User } from '../../src/entities/User.ts'
import logger from '../../src/config/logger.ts'
// import { truncateTables } from '../utils/index.ts'

describe('POST /auth/register', () => {
    let connection: DataSource
    //Arrange
    const userData = {
        firstName: 'Prashant',
        lastName: 'Chouhan',
        email: 'pch@gmail.com',
        password: 'SecretPassword123',
        role: 'customer',
    }
    beforeAll(async () => {
        connection = await AppDataSource.initialize()
    })

    beforeEach(async () => {
        await connection.dropDatabase()
        await connection.synchronize()
        //Database truncate
        // await truncateTables(connection)
    })

    afterAll(async () => {
        if (connection?.isInitialized) {
            await connection.destroy()
        }
    })
    describe('Given all fields', () => {
        it('Should return the 201 status code.', async () => {
            //AAA

            // Arrange
            // userData is defined at describe level

            //Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)
            //Assert
            expect(response.statusCode).toBe(201)
        })
        it('Should return JSON with user data', async () => {
            //AAA

            // Arrange
            // userData is defined at describe level

            //Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)
            //Assert
            expect(response.headers['content-type']).toEqual(
                expect.stringContaining('json'),
            )
        })
        it('should persist the user in the database', async () => {
            //AAA

            //1.  Arrange
            // userData is defined at describe level

            //2. Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)
            //3. Assert
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(1)
            expect(users[0].email).toBe(userData.email)
            expect(users[0].firstName).toBe(userData.firstName)
            expect(users[0].lastName).toBe(userData.lastName)
            // expect(users[0].password).toBe(userData.password)
            // const user = await userRepository.findOneBy({
            //     email: userData.id,
            // })
            // expect(user).not.toBeNull()
        })
        it('it should return user id', async () => {
            //AAA

            // Arrange
            // userData is defined at describe level

            //Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)
            //Assert
            // console.log("user response comes", response.body)
            expect(response.body).toHaveProperty('id')
        })
        it('should assign a customer role', async () => {
            //AAA

            // Arrange
            // userData is defined at describe level

            //Act
            await request(app).post('/auth/register').send(userData)
            //Assert
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(1)
            expect(users[0]).toHaveProperty('role')
            expect(users[0].role).toBe('customer')
        })
        it('should store the hashed password in the database', async () => {
            //1. Arrange
            // userData is defined at describe level

            //2.Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)
            //3. Assert

            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(1)
            // console.log("Stored password:", users[0].password);
            expect(users[0].password).not.toBe(userData.password) // Ensure the stored password is not the same as the plain text password
            expect(users[0].password).toHaveLength(60) // Ensure that there is one user in the database
            expect(users[0].password).toMatch(/^\$2[aby]\$.{56}$/) // Check if the stored password matches the bcrypt hash format
            // Optionally, you can also check if the stored password matches a hashed version of the original password using a hashing library like bcrypt.
        })
        //email exists test
        it('should return 400 if email already exists', async () => {
            //1. Arrange
            // DB is reset in beforeEach, so seed a user with the same email first
            const userRepository = connection.getRepository(User)
            await userRepository.save({ ...userData, role: 'customer' })

            //2. Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData) // Attempt to register the same email again
            logger.info('Response body:', response.body) // Log the response body for debugging

            //3. Assert
            expect(response.statusCode).toBe(400)
            const users = await userRepository.find()
            expect(users).toHaveLength(1) // Ensure no duplicate user was created
        })
    })
    describe('fields are missing', () => {
        it('should return 400 if email is missing', async () => {
            //1. Arrange
            const userDataWithoutEmail = { ...userData, email: undefined }

            //2. Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataWithoutEmail)

            //3. Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0) // Ensure no user was created
        })
    })
})
