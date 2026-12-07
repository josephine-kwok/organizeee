/**
db: 
id : ObjectId
title: varchar
description: varchar
status: varchar // bisa pending, completed
dueDate: date
reminderBefore: 30 mins before due date
UserId: objectId
 */

import Task from "../models/Task.js"

export const taskTypeDefs = `#graphql
    type Task {
        _id: ID
        title: String
        status: String
        dueDate: String
        reminderBefore: Int
        userId: ID   
    }

    input TaskInput {
        title: String!
        dueDate: String!
    }

    input UpdateTaskInput {
        title: String
        dueDate: String
        status: String
    }

    type Query {
        getTasks: [Task]
    }

    type Mutation {
        addTask(payload: TaskInput!): Task
        updateTaskById(payload: UpdateTaskInput, taskId: ID): Task
        deleteTaskById(taskId: ID): String
    }
`

export const taskResolvers = {
    Query: {
        getTasks: async (_, args, contextValue) => {
            const auth = await contextValue.authN()

            const tasksData = await Task.getTasks(auth._id)
            return tasksData
        }
    },

    Mutation: {
        addTask: async (parent, args, contextValue, info) => {
            const { payload } = args
            const auth = await contextValue.authN()

            const newTask = await Task.addTask(payload, auth._id)
            return newTask

        },

        updateTaskById: async (parent, args, contextValue, info) => {
            const { payload, taskId } = args
            const auth = await contextValue.authN()

            const updatedData = await Task.updateTaskById(payload, taskId, auth._id)
            console.log(updatedData);
            
            return updatedData
        },

        deleteTaskById: async (parent, args, contextValue, info) => {
            const { taskId } = args
            const auth = await contextValue.authN()

            const deletedData = await Task.deleteTaskById(taskId, auth._id)
            console.log(deletedData);

            return deletedData
        }
    }
}