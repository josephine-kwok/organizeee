import { jest } from '@jest/globals'
import { ApolloServer } from '@apollo/server'

const first = jest.fn()
const create = jest.fn()
const collection = { where: jest.fn(() => ({ first })), create }

jest.unstable_mockModule('@mongoloquent/core', () => ({
    DB: { collection: jest.fn(() => collection) },
    Model: class { },
}))
jest.unstable_mockModule('../src/helpers/bcrypt.js', () => ({
    hashPassword: jest.fn(() => 'hashed'),
    comparePassword: jest.fn(),
}))
jest.unstable_mockModule('../src/helpers/jwt.js', () => ({
    signToken: jest.fn(() => 'token123'),
}))
jest.unstable_mockModule('../src/models/habit.js', () => ({ Habit: class { } }))

const { userTypeDefs, userResolvers } = await import('../src/schemas/userSchema.js')
const { comparePassword } = await import('../src/helpers/bcrypt.js')

const server = new ApolloServer({ typeDefs: userTypeDefs, resolvers: userResolvers })

const run = async (query, variables, contextValue = {}) => {
    const res = await server.executeOperation({ query, variables }, { contextValue })
    return res.body.singleResult
}

const USER_ID = '65f000000000000000000001'

beforeEach(() => {
    jest.clearAllMocks()
    collection.where.mockReturnValue({ first })
})

describe('register', () => {
    const query = `mutation($newUser: UserInput!) { register(newUser: $newUser) }`
    const valid = { name: 'Budi', email: 'budi@mail.com', password: '12345' }

    it('berhasil register', async () => {
        first.mockResolvedValue(null)

        const result = await run(query, { newUser: valid })

        expect(result.errors).toBeUndefined()
        expect(result.data.register).toBe('Register berhasil')
        expect(create).toHaveBeenCalledWith({ name: 'Budi', email: 'budi@mail.com', password: 'hashed' })
    })

    it('gagal kalau email sudah dipakai', async () => {
        first.mockResolvedValue({ _id: '1' })

        const result = await run(query, { newUser: valid })

        expect(result.errors[0].message).toBe('Email already exists')
        expect(create).not.toHaveBeenCalled()
    })

    it.each([
        [{ ...valid, name: '  ' }, 'Name is required'],
        [{ ...valid, email: '' }, 'Email is required'],
        [{ ...valid, password: '123' }, 'Password min 5 character'],
        [{ ...valid, email: 'bukan-email' }, 'Invalid email format'],
    ])('validasi gagal: %#', async (newUser, msg) => {
        const result = await run(query, { newUser })

        expect(result.errors[0].message).toBe(msg)
        expect(create).not.toHaveBeenCalled()
    })
})

describe('login', () => {
    const query = `mutation($payload: LoginInput!) { login(payload: $payload) }`
    const payload = { email: 'budi@mail.com', password: '12345' }

    it('berhasil login, return token', async () => {
        first.mockResolvedValue({ _id: '1', email: payload.email, password: 'hashed' })
        comparePassword.mockReturnValue(true)

        const result = await run(query, { payload })

        expect(result.errors).toBeUndefined()
        expect(result.data.login).toBe('token123')
    })

    it('gagal kalau email tidak ditemukan', async () => {
        first.mockResolvedValue(null)

        const result = await run(query, { payload })

        expect(result.errors[0].message).toBe('Invalid email/password')
    })

    it('gagal kalau password salah', async () => {
        first.mockResolvedValue({ _id: '1', email: payload.email, password: 'hashed' })
        comparePassword.mockReturnValue(false)

        const result = await run(query, { payload })

        expect(result.errors[0].message).toBe('Invalid email/password')
    })
})

describe('getUserById', () => {
    it('return user sesuai id', async () => {
        first.mockResolvedValue({ _id: USER_ID, name: 'Budi', email: 'budi@mail.com' })

        const result = await run(
            `query($userId: ID) { getUserById(userId: $userId) { name email } }`,
            { userId: USER_ID }
        )

        expect(result.errors).toBeUndefined()
        expect(result.data.getUserById).toEqual({ name: 'Budi', email: 'budi@mail.com' })
    })
})

describe('getProfile', () => {
    const query = `query { getProfile { name email } }`

    it('return profile user yang login', async () => {
        const authN = jest.fn().mockResolvedValue({ _id: USER_ID })
        first.mockResolvedValue({ _id: USER_ID, name: 'Budi', email: 'budi@mail.com' })

        const result = await run(query, undefined, { authN })

        expect(authN).toHaveBeenCalled()
        expect(result.data.getProfile.name).toBe('Budi')
    })

    it('error kalau belum login', async () => {
        const authN = jest.fn().mockRejectedValue(new Error('Unauthorized'))

        const result = await run(query, undefined, { authN })

        expect(result.errors[0].message).toBe('Unauthorized')
    })
})
