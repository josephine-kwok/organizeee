import { DB, Model } from '@mongoloquent/core';
import { ObjectId } from 'mongodb';
import { User } from './user.js';

export class Habit extends Model {
    user(){
        return this.belongsTo(User)
    }
    
    static getCollection() {
        const collection = DB.collection("habits")

        return collection
    }

    static async getAllHabits(userId) {
        const collection = this.getCollection()
        const habits = await collection.where('userId', new ObjectId(String(userId))).get()

        return habits
    }

    static async createHabit(input) {
        const {name, frequency, userId} = input 

        if (!name) throw new Error ('Name is required')

        const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/
        const reminderTime = input.reminderTime || '13:00'
        if (!TIME_REGEX.test(reminderTime)) {
            throw new Error ('Reminder time must be HH:mm')
        }

        const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
        const startDate = input.startDate || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta'}) 
        if (!DATE_REGEX.test(startDate)) {
            throw new Error ('Start date must be YYYY-MM-DD')
        }

        const collection = this.getCollection()
        
        console.log(await collection.create({name, frequency, startDate, reminderTime, isActive: true, completedDates: [], userId: new ObjectId(String(userId))}));
        
        // completedDates untuk lingkaran mana aja yg udh di isi
        // completedDates: ["2026-11-30", "2026-12-01", "2026-12-03", "2026-12-04", "2026-12-05"]
        // Mo, Tu, Th, Fr, Sa keisi. We dan Su kosong.

        return 'Berhasil create habit'
    }

    static async checkHabit(date, habitId, userId) {
        const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
        if (!DATE_REGEX.test(date)) {
            throw new Error ('Date must be YYYY-MM-DD')
        }

        const collection = this.getCollection()

        const habit = await collection  
            .where('_id', new ObjectId(String(habitId)))
            .where('userId', new ObjectId(String(userId)))
            .first()
        if (!habit) throw new Error ('Habit not found')

        const dates = habit.completedDates || []
        const newDate = dates.includes(date) ? dates.filter(d => d !== date) : [...dates, date]

        await this.getCollection().where('_id', habit._id)
            .update({ completedDates: newDate })
        
        return { ...habit, completedDates: newDate }
    }

    static async deleteHabit(habitId, userId) {
        const collection = this.getCollection()
        const habit = await collection
            .where('_id', new ObjectId(String(habitId)))
            .where('userId', new ObjectId(String(userId)))
            .first()

        if (!habit) throw new Error ('Habit not found')

        await this.getCollection()
            .where('_id', habit._id)
            .delete()

        return 'Berhasil delete habit'
    }

    static async updateHabit(habitId, userId, input) {
        const habit = await this.find(habitId)
        if (!habit || String(habit.userId) !== (String(userId))) {
            throw new Error ('Habit not found')
        }

        const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/
        const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
        let changes = false

        if (input.name !== undefined) {
            if (!input.name) throw new Error ('Name is required')
            habit.name = input.name
            changes = true
        }

        if (input.reminderTime !== undefined) {
            if (!TIME_REGEX.test(input.reminderTime)) {
                throw new Error('Reminder time must be HH:mm')
            }
            habit.reminderTime = input.reminderTime
            changes = true
        }
        
        if (input.isActive !== undefined) {
            habit.isActive = input.isActive
            changes = true
        }

        if (input.startDate !== undefined) {
            if (!DATE_REGEX.test(input.startDate)) {
                throw new Error('Start date must be YYYY-MM-DD')
            }
            habit.startDate = input.startDate
            changes = true
        }

        if (!changes) throw new Error ('Nothing to update')

        await habit.save()
        
        return 'Berhasil update habit'
    }
}