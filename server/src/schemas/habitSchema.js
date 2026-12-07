import { Habit } from "../models/habit.js"

export const habitTypeDefs = `
    type Habit {
        _id: ID
        name: String
        frequency: String
        reminderTime: String
        startDate: String
        isActive: Boolean
        completedDates: [String]
        userId: ID
    }

    type Query {
        getAllHabits(userId: ID): [Habit]
    }

    input HabitInput {
        name: String
        reminderTime: String
        startDate: String
    }

    input HabitUpdate {
        name: String
        reminderTime: String
        startDate: String
        isActive: Boolean
    }

    type Mutation {
        createHabit(newHabit: HabitInput!): String
        checkHabit(habitId: ID, date: String!): Habit 
        deleteHabit(habitId: ID): String
        updateHabit(habitId: ID, input: HabitUpdate!): String
    }
`

export const habitResolvers = {
    Query: {
        getAllHabits: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const habits = await Habit.getAllHabits(auth._id)

            return habits
        }
    },
    Mutation: {
        createHabit: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const {name, reminderTime, startDate} = args.newHabit
            const habit = await Habit.createHabit({ name, reminderTime, startDate, frequency: 'daily', userId: auth._id })

            return habit
        },
        checkHabit: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const {habitId, date} = args
            const habit = await Habit.checkHabit(date, habitId, auth._id)

            return habit
        },
        deleteHabit: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const {habitId} = args
            const habit = await Habit.deleteHabit(habitId, auth._id)

            return habit
        },
        updateHabit: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const {habitId} = args
            const {name, reminderTime, startDate, isActive} = args.input
            const habit = await Habit.updateHabit(habitId, auth._id, {name, reminderTime, startDate, isActive })

            return habit
        }
        
    }
}