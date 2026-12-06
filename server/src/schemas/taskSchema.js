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

const taskTypeDefs = `#graphql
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

const taskResolvers = {
    Query: {
        getTasks: async (_, args) => {
            const userId = "6b12e75cfb064a0349292c9c" // temp userid

            const tasksData = await Task.getTasks(userId)
            return tasksData
        }
    },

    Mutation: {
        addTask: async (parent, args, contextValue, info) => {
            const { payload } = args
            const userId = "6b13fdd67d4bf16cc4f6ad49" // for temporary use

            const newTask = await Task.addTask(payload, userId)
            return newTask

        },

        updateTaskById: async (parent, args, contextValue, info) => {
            const { payload, taskId } = args
            const userId = "6b12e75cfb064a0349292c9c"

            const updatedData = await Task.updateTaskById(payload, taskId, userId)
            console.log(updatedData);
            
            return updatedData
        },

        deleteTaskById: async (parent, args, contextValue, info) => {
            const { taskId } = args
            const userId = "6b12e75cfb064a0349292c9c"

            const deletedData = await Task.deleteTaskById(taskId, userId)
            console.log(deletedData);

            return deletedData
        }
    }
}

export { taskTypeDefs, taskResolvers }