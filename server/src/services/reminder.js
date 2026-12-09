import cron from 'node-cron'
import nodemailer from 'nodemailer'
import { DB } from '@mongoloquent/core'
import { ObjectId } from 'mongodb'
import Notification from '../models/notif.js'
import { APP_NAME, habitEmail, taskEmail } from '../helpers/emailTemplate.js'

const TZ = 'Asia/Jakarta'
const isTest = () => process.env.EMAIL_MODE === 'test'
const isLog = () => process.env.EMAIL_MODE === 'log'

// ---------- EMAIL ----------
let testTransporter = null
let gmailTransporter = null
let warnedMissingCreds = false

// App Password dari Google biasanya ditampilkan dengan spasi
// ("abcd efgh ijkl mnop"), jadi spasinya dibuang otomatis.
const getEmailUser = () => (process.env.EMAIL_USER || '').trim()
const getEmailPass = () => (process.env.EMAIL_PASS || '').replace(/\s+/g, '')

const hasGmailCreds = () => Boolean(getEmailUser() && getEmailPass())

const warnMissingCreds = () => {
    if (warnedMissingCreds) return
    warnedMissingCreds = true

    console.error(
        '❌ EMAIL_USER / EMAIL_PASS belum diisi di server/.env, ' +
        'jadi email tidak bisa dikirim.\n' +
        '   Isi dengan alamat Gmail dan App Password (bukan password biasa),\n' +
        '   atau pakai EMAIL_MODE=log / EMAIL_MODE=test untuk mencoba tanpa Gmail.'
    )
}

const getTransporter = async () => {
    if (isTest()) {
        if (!testTransporter) {
            const acc = await nodemailer.createTestAccount()

            testTransporter = nodemailer.createTransport({
                host: 'smtp.ethereal.email',
                port: 587,
                auth: {
                    user: acc.user,
                    pass: acc.pass
                }
            })
        }

        return testTransporter
    }

    if (!gmailTransporter) {
        gmailTransporter = nodemailer.createTransport({
            host: 'smtp.gmail.com',
            port: 465,
            secure: true,
            connectionTimeout: 15000,
            greetingTimeout: 15000,
            socketTimeout: 20000,
            auth: {
                user: getEmailUser(),
                pass: getEmailPass()
            }
        })
    }

    return gmailTransporter
}

// ---------- SEND EMAIL ----------
// Mengembalikan true kalau email terkirim, false kalau gagal.
// Hasil ini dipakai supaya yang gagal bisa dicoba lagi menit berikutnya.
const sendEmail = async (to, mail) => {
    if (isLog()) {
        console.log(`📧 Email ke ${to}\nSubject: ${mail.subject}\n${mail.text}\n`)
        return true
    }

    if (!isTest() && !hasGmailCreds()) {
        warnMissingCreds()
        return false
    }

    try {
        const transporter = await getTransporter()

        const info = await transporter.sendMail({
            from: `"${APP_NAME}" <${getEmailUser() || 'noreply@example.com'}>`,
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

        return true

    } catch (err) {
        console.error('Gagal kirim email ke', to, '-', err.code || '', err.message)

        if (err.code === 'EAUTH') {
            console.error(
                '   Login Gmail ditolak. Pastikan memakai App Password ' +
                '(verifikasi 2 langkah harus aktif) dan EMAIL_USER benar.'
            )
        }

        return false
    }
}

// ---------- GET USER ----------
const getUser = async (userId) =>
    await DB.collection('users')
        .where('_id', new ObjectId(String(userId)))
        .first()

// ---------- HELPER ----------
const formatJam = (date) =>
    date.toLocaleTimeString('en-GB', {
        timeZone: TZ,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    })

const formatTanggal = (date) =>
    date.toLocaleDateString('id-ID', {
        timeZone: TZ,
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    })

const toDateStr = (v) => {
    if (!v) return null

    const d = new Date(v)

    return isNaN(d)
        ? null
        : d.toLocaleDateString('en-CA', { timeZone: TZ })
}

// Bikin notifikasi (sekali saja), lalu kembalikan notifikasi itu
// kalau emailnya MASIH PERLU dikirim. Kalau email sebelumnya gagal,
// notifikasi yang sama akan dikembalikan lagi di menit berikutnya.
const getPendingEmailNotif = async (data) => {
    const created = await Notification.createOnce(data)
    const notif = created || await Notification.findByDedupeKey(data.dedupeKey)

    // Notifikasi lama (sebelum ada field emailSent) dianggap sudah selesai
    if (!notif || notif.emailSent !== false) return null

    return notif
}

// ---------- HABIT ----------
const remindHabits = async (now, today) => {
    const habits = await DB.collection('habits')
        .where('reminderTime', '=', now)
        .where('isActive', '=', true)
        .get()

    // Habit yang sudah melewati tanggal mulai
    // dan belum dicentang hari ini
    const belum = habits.filter(h => {
        const start = toDateStr(h.startDate)

        return start &&
            start <= today &&
            !(h.completedDates || []).includes(today)
    })

    const perUser = new Map()

    for (const h of belum) {
        const dedupeKey = `habit:${h._id}:${today}`

        const notif = await getPendingEmailNotif({
            userId: h.userId,
            type: 'habit',
            title: 'Waktunya habit!',
            message: `Jangan lupa: ${h.name}`,
            refId: h._id,
            dedupeKey
        })

        if (!notif) continue

        const key = String(h.userId)

        if (!perUser.has(key)) {
            perUser.set(key, {
                userId: h.userId,
                names: [],
                keys: []
            })
        }

        perUser.get(key).names.push(h.name)
        perUser.get(key).keys.push(dedupeKey)
    }

    // Satu email per user
    for (const { userId, names, keys } of perUser.values()) {
        const user = await getUser(userId)

        // User tidak punya email: tandai selesai supaya tidak dicek terus
        if (!user?.email) {
            for (const k of keys) await Notification.markEmailSent(k)
            continue
        }

        const mail = habitEmail({
            name: user.name,
            habits: names
        })

        const ok = await sendEmail(user.email, mail)

        if (ok) {
            for (const k of keys) await Notification.markEmailSent(k)
        }
    }
}

// ---------- TASK ----------
const remindTasks = async (nowDate) => {
    const tasks = await DB.collection('tasks')
        .where('status', '=', 'pending')
        .get()

    for (const t of tasks) {
        const due = new Date(t.dueDate)

        if (isNaN(due)) continue

        const remindAt = new Date(
            due.getTime() - (t.reminderBefore || 30) * 60000
        )

        // Sudah waktunya diingatkan,
        // tetapi deadline belum lewat
        if (nowDate >= remindAt && nowDate < due) {
            const jam = formatJam(due)
            const dedupeKey = `task:${t._id}:${due.getTime()}`

            const notif = await getPendingEmailNotif({
                userId: t.userId,
                type: 'task',
                title: 'Deadline segera!',
                message: `Tugas "${t.title}" jatuh tempo jam ${jam} WIB`,
                refId: t._id,
                dedupeKey
            })

            if (!notif) continue

            const user = await getUser(t.userId)

            if (!user?.email) {
                await Notification.markEmailSent(dedupeKey)
                continue
            }

            const mail = taskEmail({
                name: user.name,
                title: t.title,
                jam,
                tanggal: formatTanggal(due)
            })

            const ok = await sendEmail(user.email, mail)

            if (ok) await Notification.markEmailSent(dedupeKey)
        }
    }
}

// ---------- SCHEDULER ----------
let running = false

export const startReminder = () => {
    // Unique index untuk dedupeKey
    Notification.ensureIndexes().catch(err =>
        console.error('Gagal membuat index notifications:', err.message)
    )

    cron.schedule('* * * * *', async () => {
        if (running) return

        running = true

        try {
            const nowDate = new Date()
            const now = formatJam(nowDate)

            const today = nowDate.toLocaleDateString(
                'en-CA',
                { timeZone: TZ }
            )

            try {
                await remindHabits(now, today)
            } catch (err) {
                console.error('Habit reminder error:', err)
            }

            try {
                await remindTasks(nowDate)
            } catch (err) {
                console.error('Task reminder error:', err)
            }

        } finally {
            running = false
        }

    }, { timezone: TZ })

    // Cek koneksi Gmail ketika server mulai
    if (!isTest() && !isLog()) {
        if (!hasGmailCreds()) {
            warnMissingCreds()
        } else {
            getTransporter()
                .then(t => t.verify())
                .then(() => console.log('📧 Email siap (Gmail terhubung)'))
                .catch(err =>
                    console.error('Email gagal terhubung:', err.code || '', err.message)
                )
        }
    }

    console.log('⏰ Reminder scheduler jalan')
}