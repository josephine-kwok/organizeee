import { DB, Model } from '@mongoloquent/core';
import { comparePassword, hashPassword } from '../helpers/bcrypt.js';
import { signToken } from '../helpers/jwt.js';
import { ObjectId } from 'mongodb';
import { Habit } from './habit.js';

export class User extends Model {
    habits() {
        return this.hasMany(Habit)
    }
    
    static getCollection() {
        const collection = DB.collection("users")

        return collection
    }

    static async getUserById(id) {
        const collection = this.getCollection()
        const user = await collection.where('_id', new ObjectId(String(id))).first()

        return user
    }

    static async register(data) {
        const {name, email, password} = data

        if (!name || !name.trim()) throw new Error ('Name is required')
        if (!email) throw new Error ('Email is required')
        if (!password || password.trim().length < 5) throw new Error ('Password min 5 character')
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(email)) {
            throw new Error ('Invalid email format')
        }

        const collection = this.getCollection()

        const emailUnique = await collection.where('email', email).first()
        if (emailUnique) throw new Error ('Email already exists')

        const hashPass = hashPassword(password)
        await collection.create({ name, email, password: hashPass })

        return 'Register berhasil'
    }

    static async login(data) {
        const {email, password} = data
        const collection = this.getCollection()

        const user = await collection.where('email', email).first()
        if (!user) throw new Error ('Invalid email/password')

        const verifyPass = comparePassword(password, user.password)
        if (!verifyPass) throw new Error ('Invalid email/password')
        
        const payload = {
            _id: user._id,
            email: user.email
        }

        const access_token = signToken(payload)
        return access_token 
    }
}