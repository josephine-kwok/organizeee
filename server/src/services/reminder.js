import cron from 'node-cron'
import nodemailer from 'nodemailer'
import { DB } from '@mongoloquent/core'
import { ObjectId } from 'mongodb'
import Notification from '../models/notif.js'
import { APP_NAME, habitEmail, taskEmail } from '../helpers/emailTemplate.js'

const TZ = 'Asia/Jakarta'
const isTest = () => process.env.EMAIL_MODE === 'test'

// ---------- EMAIL ----------
let testTransporter = null
let gmailTransporter = null

const getTransporter = async () => {
    if (isTest()) {
        if (!testTransporter) {
            const acc = await nodemailer.createTestAccount()
            testTransporter = nodemailer.createTransport({
                host: 'smtp.ethereal.email',
                port: 587,
                auth: { user: acc.user, pass: acc.pass }
            })
        }
        return testTransporter
    }

    if (!gmailTransporter) {
        gmailTransporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
        })
    }
    return gmailTransporter
}

// mail = { subject, html, text } dari emailTemplate.js
const sendEmail = async (to, mail) => {
    if (process.env.EMAIL_MODE === 'log') {
        console.log(`📧 Email ke ${to}\nSubject: ${mail.subject}\n${mail.text}\n`)
        return
    }
    try {
        const transporter = await getTransporter()
        const info = await transporter.sendMail({
            from: `"${APP_NAME}" <${process.env.EMAIL_USER || 'noreply@example.com'}>`,
            to,
            subject: mail.subject,
            html: mail.html,
            text: mail.text
        })

        if (isTest()) {
            console.log('Preview email:', nodemailer.getTestMessageUrl(info))
        } else {
            console.log('📧 Email terkirim ke', to)
        }
    } catch (err) {
        console.error('Gagal kirim email ke', to, err.message)
    }
}

const getUser = async (userId) =>
    await DB.collection('users')
        .where('_id', new ObjectId(String(userId)))
        .first()

// ---------- HELPER ----------
const formatJam = (date) =>
    date.toLocaleTimeString('en-GB', {
        timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    })

const formatTanggal = (date) =>
    date.toLocaleDateString('id-ID', {
        timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long'
    })

// normalisasi ke tanggal WIB (YYYY-MM-DD), null kalau tidak valid
const toDateStr = (v) => {
    if (!v) return null
    const d = new Date(v)
    return isNaN(d) ? null : d.toLocaleDateString('en-CA', { timeZone: TZ })
}

// ---------- HABIT ----------
const remindHabits = async (now, today) => {
    const habits = await DB.collection('habits')
        .where('reminderTime', '=', now)
        .where('isActive', '=', true)
        .get()

    // sudah lewat tanggal mulai dan hari ini belum dicentang
    const belum = habits.filter(h => {
        const start = toDateStr(h.startDate)
        return start && start <= today && !(h.completedDates || []).includes(today)
    })

    const perUser = new Map()

    for (const h of belum) {
        const saved = await Notification.createOnce({
            userId: h.userId,
            type: 'habit',
            title: 'Waktunya habit!',
            message: `Jangan lupa: ${h.name}`,
            refId: h._id,
            dedupeKey: `habit:${h._id}:${today}`
        })
        if (!saved) continue   // sudah pernah diingetin hari ini

        const key = String(h.userId)
        if (!perUser.has(key)) perUser.set(key, { userId: h.userId, names: [] })
        perUser.get(key).names.push(h.name)
    }

    // satu email per user
    for (const { userId, names } of perUser.values()) {
        const user = await getUser(userId)
        if (!user?.email) continue

        await sendEmail(user.email, habitEmail({
            name: user.name,
            habits: names,
            appUrl: process.env.CLIENT_URL
        }))
    }
}

// ---------- TASK ----------
const remindTasks = async (nowDate) => {
    const tasks = await DB.collection('tasks').where('status', '=', 'pending').get()

    for (const t of tasks) {
        const due = new Date(t.dueDate)
        if (isNaN(due)) continue   // dueDate tidak valid, lewati

        const remindAt = new Date(due.getTime() - (t.reminderBefore || 30) * 60000)

        // sudah waktunya diingetin, tapi deadline belum lewat
        if (nowDate >= remindAt && nowDate < due) {
            const jam = formatJam(due)

            const saved = await Notification.createOnce({
                userId: t.userId,
                type: 'task',
                title: 'Deadline segera!',
                message: `Tugas "${t.title}" jatuh tempo jam ${jam} WIB`,
                refId: t._id,
                // ikut dueDate, jadi kalau jadwal diubah reminder muncul lagi
                dedupeKey: `task:${t._id}:${due.getTime()}`
            })
            if (!saved) continue   // sudah pernah diingetin

            const user = await getUser(t.userId)
            if (!user?.email) continue

            await sendEmail(user.email, taskEmail({
                name: user.name,
                title: t.title,
                jam,
                tanggal: formatTanggal(due),
                appUrl: process.env.CLIENT_URL
            }))
        }
    }
}

// ---------- SCHEDULER ----------
let running = false

export const startReminder = () => {
    // unique index untuk dedupeKey (aman dipanggil berulang)
    Notification.ensureIndexes().catch(err =>
        console.error('Gagal membuat index notifications:', err.message)
    )

    cron.schedule('* * * * *', async () => {
        if (running) return   // run sebelumnya belum selesai
        running = true

        try {
            const nowDate = new Date()
            const now = formatJam(nowDate)
            const today = nowDate.toLocaleDateString('en-CA', { timeZone: TZ })

            try { await remindHabits(now, today) }
            catch (err) { console.error('Habit reminder error:', err) }

            try { await remindTasks(nowDate) }
            catch (err) { console.error('Task reminder error:', err) }
        } finally {
            running = false
        }
    }, { timezone: TZ })

    // cek login Gmail pas server start
    if (!isTest() && process.env.EMAIL_MODE !== 'log') {
        getTransporter()
            .then(t => t.verify())
            .then(() => console.log('📧 Email siap (Gmail terhubung)'))
            .catch(err => console.error('Email gagal terhubung:', err.message))
    }

    console.log('⏰ Reminder scheduler jalan')
}