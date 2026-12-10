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
            const userRepository = connection.getRepository(User)

            const users = await userRepository.find()
            expect((response.body as Record<string, string>).id).toBe(
                users[0].id,
            )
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

        it('should return the access token and refresh token inside a cookie', async () => {
            //1. Arrange
            // userData is defined at describe level

            //2. Act
            const response = await request(app)
                .post('/auth/register')
                .send(userData)

            //3. Assert
            interface Headers {
                'set-cookie'?: string[]
            }
            const cookies = (response.headers as Headers)['set-cookie'] || []
            console.log('Cookies received:', cookies) // Log the cookies for debugging
            // Express orders attributes as: Max-Age; Path; Expires; HttpOnly; SameSite
            // so check each attribute independently instead of a fixed order.
            const accessCookie = cookies.find((c) =>
                c.startsWith('accessToken='),
            )
            expect(accessCookie).toBeDefined()
            expect(accessCookie).toMatch(/^accessToken=[^;]+;/)
            expect(accessCookie).toMatch(/Path=\//)
            expect(accessCookie).toMatch(/HttpOnly/)
            expect(accessCookie).toMatch(/SameSite=Strict/)
            // TODO: add refreshToken assertions once refresh tokens are implemented
            const refreshCookie = cookies.find((c) =>
                c.startsWith('refreshToken='),
            )
            expect(refreshCookie).toBeDefined()
            expect(refreshCookie).toMatch(/^refreshToken=[^;]+;/)
            expect(refreshCookie).toMatch(/Path=\//)
            expect(refreshCookie).toMatch(/HttpOnly/)
            expect(refreshCookie).toMatch(/SameSite=Strict/)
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
        it('should return 400 status code if firstName is missing', async () => {
            // Arrange
            const userDataWithoutFirstName = {
                ...userData,
                firstName: '',
            }
            // Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataWithoutFirstName)

            // Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0)
        })
        it('should return 400 status code if lastName is missing', async () => {
            // Arrange
            const userDataWithoutLastName = {
                ...userData,
                lastName: '',
            }
            // Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataWithoutLastName)

            // Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0)
        })

        it('should return 400 status code if password is missing', async () => {
            // Arrange
            const userDataWithoutPassword = {
                ...userData,
                password: '',
            }
            // Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataWithoutPassword)

            // Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0)
        })
    })

    describe('Fields are not in proper format', () => {
        it('should trim the email field', async () => {
            // Arrange
            const userDataTrimmed = {
                ...userData,
                email: ' rakesh@mern.space ', // Email with leading and trailing spaces
            }
            // Act
            await request(app).post('/auth/register').send(userDataTrimmed)

            // Assert
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            const user = users[0]
            expect(user.email).toBe('rakesh@mern.space')
        })
        it('should return 400 status code if email is not a valid email', async () => {
            // Arrange
            const userDataEmailInvalid = {
                ...userData,
                email: 'prc_dd.space', // Invalid email
            }
            // Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataEmailInvalid)

            // Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0)
        })
        it('should return 400 status code if password length is less than 8 chars', async () => {
            // Arrange
            const userDataPasswordInvalid = {
                ...userData,
                password: 'pass', // less than 8 chars
            }
            // Act
            const response = await request(app)
                .post('/auth/register')
                .send(userDataPasswordInvalid)

            // Assert
            expect(response.statusCode).toBe(400)
            const userRepository = connection.getRepository(User)
            const users = await userRepository.find()
            expect(users).toHaveLength(0)
        })
    })
})
