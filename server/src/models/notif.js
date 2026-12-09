import { DB, Model } from '@mongoloquent/core'
import { ObjectId } from 'mongodb'

export default class Notification extends Model {
    static getCollection() {
        return DB.collection("notifications")
    }

    // dipanggil sekali saat startup; menjamin dedupeKey unik
    static async ensureIndexes() {
        try {
            await this.getCollection().createIndex({ dedupeKey: 1 }, { unique: true })
        } catch (err) {
            console.warn('Gagal bikin index dedupeKey:', err.message)
        }
    }

    static async getNotifications(userId) {
        const collection = this.getCollection()
        const data = await collection
            .where("userId", new ObjectId(String(userId)))
            .get()

        // terbaru di atas, maksimal 50
        return [...data]
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
            .slice(0, 50)
    }

    // cari notifikasi berdasarkan dedupeKey (dipakai untuk mengulang email yang gagal)
    static async findByDedupeKey(dedupeKey) {
        return await this.getCollection().where("dedupeKey", dedupeKey).first()
    }

    // tandai email untuk notifikasi ini sudah terkirim
    static async markEmailSent(dedupeKey) {
        await this.getCollection()
            .where("dedupeKey", dedupeKey)
            .update({ emailSent: true })
    }

    // bikin notifikasi, tapi skip kalau dedupeKey yang sama sudah pernah dibikin
    static async createOnce(notif) {
        const { userId, type, title, message, refId, dedupeKey } = notif
        // refId = id dari habit atau task
        const collection = this.getCollection()

        // jalur cepat; yang menjamin unik tetap unique index
        const exists = await collection.where("dedupeKey", dedupeKey).first()
        if (exists) return null

        const body = {
            userId: new ObjectId(String(userId)),
            type,
            title,
            message,
            refId: refId ? new ObjectId(String(refId)) : null,
            dedupeKey,
            isRead: false,
            emailSent: false,
            createdAt: new Date().toISOString()
        }

        try {
            const saved = await collection.insert(body)
            return { _id: saved._id, ...body }
        } catch (err) {
            const code = err.code ?? err.cause?.code
            if (code === 11000) return null   // duplikat dari race condition
            throw err
        }
    }

    static async readNotif(notificationId, userId) {
        if (!ObjectId.isValid(notificationId) || !ObjectId.isValid(userId)) {
            throw new Error("Invalid ID")
        }

        const collection = this.getCollection()
        await collection
            .where("_id", new ObjectId(String(notificationId)))
            .where("userId", new ObjectId(String(userId)))
            .update({ isRead: true })

        return "Berhasil tandai dibaca"
    }

    static async markAllAsRead(userId) {
        const collection = this.getCollection()
        await collection
            .where("userId", new ObjectId(String(userId)))
            .where("isRead", false)
            .update({ isRead: true })

        return "Berhasil tandai semua dibaca"
    }
}