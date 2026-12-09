import { jest } from '@jest/globals'
import { ApolloServer } from '@apollo/server'

const first = jest.fn()
const get = jest.fn()
const update = jest.fn()
const del = jest.fn()
const create = jest.fn()

// where() bisa di-chain: where().where().first()
const chain = { first, get, update, delete: del }
chain.where = jest.fn(() => chain)
const collection = { where: chain.where, create }

jest.unstable_mockModule('@mongoloquent/core', () => ({
    DB: { collection: jest.fn(() => collection) },
    Model: class {
        static async find() { }
    },
}))
jest.unstable_mockModule('../src/models/user.js', () => ({ User: class { } }))

const schemaModule = await import('../src/schemas/habitSchema.js')
console.log(Object.keys(schemaModule))
const { habitTypeDefs, habitResolvers } = schemaModule
const { Habit } = await import('../src/models/habit.js')

const server = new ApolloServer({ typeDefs: habitTypeDefs, resolvers: habitResolvers })

const authN = jest.fn()
const run = async (query, variables) => {
    const res = await server.executeOperation({ query, variables }, { contextValue: { authN } })
    return res.body.singleResult
}

const USER_ID = '65f000000000000000000001'
const HABIT_ID = '65f000000000000000000002'

beforeEach(() => {
    jest.clearAllMocks()
    chain.where.mockReturnValue(chain)
    authN.mockResolvedValue({ _id: USER_ID })
})

describe('getAllHabits', () => {
    const query = `query { getAllHabits { name frequency completedDates } }`

    it('return habit milik user yang login', async () => {
        get.mockResolvedValue([{ name: 'Olahraga', frequency: 'daily', completedDates: [] }])

        const result = await run(query)

        expect(result.errors).toBeUndefined()
        expect(result.data.getAllHabits).toHaveLength(1)
        expect(result.data.getAllHabits[0].name).toBe('Olahraga')
    })

    it('error kalau belum login', async () => {
        authN.mockRejectedValue(new Error('Unauthorized'))

        const result = await run(query)

        expect(result.errors[0].message).toBe('Unauthorized')
        expect(get).not.toHaveBeenCalled()
    })
})

describe('createHabit', () => {
    const query = `mutation($newHabit: HabitInput!) { createHabit(newHabit: $newHabit) }`

    it('berhasil create dengan default reminderTime & startDate', async () => {
        const result = await run(query, { newHabit: { name: 'Baca' } })

        expect(result.errors).toBeUndefined()
        expect(result.data.createHabit).toBe('Berhasil create habit')

        const saved = create.mock.calls[0][0]
        expect(saved).toMatchObject({
            name: 'Baca',
            frequency: 'daily',
            reminderTime: '13:00',
            isActive: true,
            completedDates: [],
        })
        expect(saved.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(String(saved.userId)).toBe(USER_ID)
    })

    it('pakai reminderTime & startDate dari input', async () => {
        await run(query, {
            newHabit: { name: 'Baca', reminderTime: '07:30', startDate: '2026-12-01' },
        })

        expect(create.mock.calls[0][0]).toMatchObject({
            reminderTime: '07:30',
            startDate: '2026-12-01',
        })
    })

    it.each([
        [{ name: '' }, 'Name is required'],
        [{ name: 'A', reminderTime: '25:00' }, 'Reminder time must be HH:mm'],
        [{ name: 'A', reminderTime: '7:30' }, 'Reminder time must be HH:mm'],
        [{ name: 'A', startDate: '01-12-2026' }, 'Start date must be YYYY-MM-DD'],
    ])('validasi gagal: %#', async (newHabit, msg) => {
        const result = await run(query, { newHabit })

        expect(result.errors[0].message).toBe(msg)
        expect(create).not.toHaveBeenCalled()
    })
})

describe('checkHabit', () => {
    const query = `
    mutation($habitId: ID, $date: String!) {
      checkHabit(habitId: $habitId, date: $date) { completedDates }
    }
  `

    it('error kalau format tanggal salah', async () => {
        const result = await run(query, { habitId: HABIT_ID, date: '1-12-2026' })

        expect(result.errors[0].message).toBe('Date must be YYYY-MM-DD')
    })

    it('error kalau habit tidak ditemukan', async () => {
        first.mockResolvedValue(null)

        const result = await run(query, { habitId: HABIT_ID, date: '2026-12-01' })

        expect(result.errors[0].message).toBe('Habit not found')
        expect(update).not.toHaveBeenCalled()
    })

    it('menambah tanggal kalau belum dicentang', async () => {
        first.mockResolvedValue({ _id: HABIT_ID, completedDates: ['2026-11-30'] })

        const result = await run(query, { habitId: HABIT_ID, date: '2026-12-01' })

        expect(result.data.checkHabit.completedDates).toEqual(['2026-11-30', '2026-12-01'])
        expect(update).toHaveBeenCalledWith({ completedDates: ['2026-11-30', '2026-12-01'] })
    })

    it('menghapus tanggal kalau sudah dicentang (toggle)', async () => {
        first.mockResolvedValue({ _id: HABIT_ID, completedDates: ['2026-11-30', '2026-12-01'] })

        const result = await run(query, { habitId: HABIT_ID, date: '2026-12-01' })

        expect(result.data.checkHabit.completedDates).toEqual(['2026-11-30'])
    })

    it('aman kalau completedDates belum ada', async () => {
        first.mockResolvedValue({ _id: HABIT_ID })

        const result = await run(query, { habitId: HABIT_ID, date: '2026-12-01' })

        expect(result.data.checkHabit.completedDates).toEqual(['2026-12-01'])
    })
})

describe('deleteHabit', () => {
    const query = `mutation($habitId: ID) { deleteHabit(habitId: $habitId) }`

    it('berhasil delete', async () => {
        first.mockResolvedValue({ _id: HABIT_ID })

        const result = await run(query, { habitId: HABIT_ID })

        expect(result.data.deleteHabit).toBe('Berhasil delete habit')
        expect(del).toHaveBeenCalled()
    })

    it('error kalau habit tidak ditemukan', async () => {
        first.mockResolvedValue(null)

        const result = await run(query, { habitId: HABIT_ID })

        expect(result.errors[0].message).toBe('Habit not found')
        expect(del).not.toHaveBeenCalled()
    })
})

describe('updateHabit', () => {
    const query = `
    mutation($habitId: ID, $input: HabitUpdate) {
      updateHabit(habitId: $habitId, input: $input)
    }
  `
    let habit

    beforeEach(() => {
        habit = { userId: USER_ID, name: 'Lama', save: jest.fn() }
        jest.spyOn(Habit, 'find').mockResolvedValue(habit)
    })

    it('berhasil update semua field', async () => {
        const result = await run(query, {
            habitId: HABIT_ID,
            input: { name: 'Baru', reminderTime: '06:00', startDate: '2026-12-10', isActive: false },
        })

        expect(result.errors).toBeUndefined()
        expect(result.data.updateHabit).toBe('Berhasil update habit')
        expect(habit).toMatchObject({
            name: 'Baru',
            reminderTime: '06:00',
            startDate: '2026-12-10',
            isActive: false,
        })
        expect(habit.save).toHaveBeenCalled()
    })

    it('isActive: false tetap dihitung sebagai perubahan', async () => {
        const result = await run(query, { habitId: HABIT_ID, input: { isActive: false } })

        expect(result.data.updateHabit).toBe('Berhasil update habit')
        expect(habit.save).toHaveBeenCalled()
    })

    it('error kalau habit tidak ada', async () => {
        Habit.find.mockResolvedValue(null)

        const result = await run(query, { habitId: HABIT_ID, input: { name: 'Baru' } })

        expect(result.errors[0].message).toBe('Habit not found')
    })

    it('error kalau habit milik user lain', async () => {
        habit.userId = '65f0000000000000000000ff'

        const result = await run(query, { habitId: HABIT_ID, input: { name: 'Baru' } })

        expect(result.errors[0].message).toBe('Habit not found')
        expect(habit.save).not.toHaveBeenCalled()
    })

    it.each([
        [{ name: '' }, 'Name is required'],
        [{ reminderTime: '99:99' }, 'Reminder time must be HH:mm'],
        [{ startDate: 'kemarin' }, 'Start date must be YYYY-MM-DD'],
        [{}, 'Nothing to update'],
    ])('validasi gagal: %#', async (input, msg) => {
        const result = await run(query, { habitId: HABIT_ID, input })

        expect(result.errors[0].message).toBe(msg)
        expect(habit.save).not.toHaveBeenCalled()
    })
})