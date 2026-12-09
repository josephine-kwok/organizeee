import { jest } from '@jest/globals'
import { ApolloServer } from '@apollo/server'

const first = jest.fn()
const get = jest.fn()
const update = jest.fn()
const insert = jest.fn()
const createIndex = jest.fn()

const chain = { first, get, update, insert, createIndex }
chain.where = jest.fn(() => chain)

jest.unstable_mockModule('@mongoloquent/core', () => ({
    DB: { collection: jest.fn(() => chain) },
    Model: class { },
}))

// sesuaikan nama file schema notif kamu (cek: ls src/schemas)
const { notificationTypeDefs, notificationResolvers } = await import('../src/schemas/notifSchema.js')
const { default: Notification } = await import('../src/models/notif.js')

const server = new ApolloServer({
    typeDefs: notificationTypeDefs,
    resolvers: notificationResolvers,
})

const authN = jest.fn()
const run = async (query, variables) => {
    const res = await server.executeOperation({ query, variables }, { contextValue: { authN } })
    return res.body.singleResult
}

const USER_ID = '65f000000000000000000001'
const NOTIF_ID = '65f000000000000000000002'

beforeEach(() => {
    jest.clearAllMocks()
        ;[first, get, update, insert, createIndex].forEach((fn) => fn.mockReset())
    chain.where.mockReturnValue(chain)
    authN.mockResolvedValue({ _id: USER_ID })
})

describe('getNotifications', () => {
    const query = `query { getNotifications { _id title createdAt } }`

    it('urut dari yang terbaru', async () => {
        get.mockResolvedValue([
            { _id: 'a', title: 'Lama', createdAt: '2026-12-01T10:00:00.000Z' },
            { _id: 'b', title: 'Baru', createdAt: '2026-12-05T10:00:00.000Z' },
            { _id: 'c', title: 'Tengah', createdAt: '2026-12-03T10:00:00.000Z' },
        ])

        const result = await run(query)

        expect(result.errors).toBeUndefined()
        expect(result.data.getNotifications.map((n) => n.title)).toEqual(['Baru', 'Tengah', 'Lama'])
    })

    it('maksimal 50 notifikasi', async () => {
        get.mockResolvedValue(
            Array.from({ length: 60 }, (_, i) => ({
                _id: String(i),
                title: `n${i}`,
                createdAt: new Date(2026, 11, 1, 0, i).toISOString(),
            }))
        )

        const result = await run(query)

        expect(result.data.getNotifications).toHaveLength(50)
    })

    it('error kalau belum login', async () => {
        authN.mockRejectedValue(new Error('Unauthorized'))

        const result = await run(query)

        expect(result.errors[0].message).toBe('Unauthorized')
        expect(get).not.toHaveBeenCalled()
    })
})

describe('readNotification', () => {
    const query = `mutation($id: ID!) { readNotification(notificationId: $id) }`

    it('berhasil tandai dibaca', async () => {
        const result = await run(query, { id: NOTIF_ID })

        expect(result.errors).toBeUndefined()
        expect(result.data.readNotification).toBe('Berhasil tandai dibaca')
        expect(update).toHaveBeenCalledWith({ isRead: true })
    })

    it('error kalau id tidak valid', async () => {
        const result = await run(query, { id: 'abc' })

        expect(result.errors[0].message).toBe('Invalid ID')
        expect(update).not.toHaveBeenCalled()
    })

    it('error kalau belum login', async () => {
        authN.mockRejectedValue(new Error('Unauthorized'))

        const result = await run(query, { id: NOTIF_ID })

        expect(result.errors[0].message).toBe('Unauthorized')
    })
})

describe('readAllNotifications', () => {
    const query = `mutation { readAllNotifications }`

    it('berhasil tandai semua dibaca', async () => {
        const result = await run(query)

        expect(result.errors).toBeUndefined()
        expect(result.data.readAllNotifications).toBe('Berhasil tandai semua dibaca')
        expect(chain.where).toHaveBeenCalledWith('isRead', false)
        expect(update).toHaveBeenCalledWith({ isRead: true })
    })
})

describe('createTestNotification', () => {
    const query = `
    mutation($title: String!, $message: String!, $type: String) {
      createTestNotification(title: $title, message: $message, type: $type) {
        _id title message type isRead
      }
    }
  `

    it('berhasil bikin notifikasi (type default habit)', async () => {
        first.mockResolvedValue(null)
        insert.mockResolvedValue({ _id: 'n1' })

        const result = await run(query, { title: 'Halo', message: 'Isi pesan' })

        expect(result.errors).toBeUndefined()
        expect(result.data.createTestNotification).toMatchObject({
            _id: 'n1',
            title: 'Halo',
            message: 'Isi pesan',
            type: 'habit',
            isRead: false,
        })

        const saved = insert.mock.calls[0][0]
        expect(String(saved.userId)).toBe(USER_ID)
        expect(saved.refId).toBeNull()
        expect(saved.dedupeKey).toContain(`test:${USER_ID}:`)
    })

    it('pakai type dari input', async () => {
        first.mockResolvedValue(null)
        insert.mockResolvedValue({ _id: 'n2' })

        const result = await run(query, { title: 'T', message: 'M', type: 'task' })

        expect(result.data.createTestNotification.type).toBe('task')
    })

    it('return null kalau dedupeKey sudah ada', async () => {
        first.mockResolvedValue({ _id: 'sudah-ada' })

        const result = await run(query, { title: 'T', message: 'M' })

        expect(result.errors).toBeUndefined()
        expect(result.data.createTestNotification).toBeNull()
        expect(insert).not.toHaveBeenCalled()
    })

    it('return null kalau duplikat dari race condition (code 11000)', async () => {
        first.mockResolvedValue(null)
        insert.mockRejectedValue({ code: 11000 })

        const result = await run(query, { title: 'T', message: 'M' })

        expect(result.errors).toBeUndefined()
        expect(result.data.createTestNotification).toBeNull()
    })

    it('error lain tetap dilempar', async () => {
        first.mockResolvedValue(null)
        insert.mockRejectedValue(new Error('DB mati'))

        const result = await run(query, { title: 'T', message: 'M' })

        expect(result.errors[0].message).toBe('DB mati')
    })
})

describe('Notification.ensureIndexes', () => {
    it('bikin unique index di dedupeKey', async () => {
        await Notification.ensureIndexes()

        expect(createIndex).toHaveBeenCalledWith({ dedupeKey: 1 }, { unique: true })
    })

    it('gak throw kalau bikin index gagal', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => { })
        createIndex.mockRejectedValue(new Error('gagal'))

        await expect(Notification.ensureIndexes()).resolves.toBeUndefined()
        expect(warn).toHaveBeenCalled()

        warn.mockRestore()
    })
})