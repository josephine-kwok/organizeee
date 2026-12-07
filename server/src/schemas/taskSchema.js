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

    type AIResponse {
        action: String
        title: String
        dueDate: String
        needsClarification: Boolean
        message: String
        task: Task
    }

    type Query {
        getTasks: [Task]
    }

    type Mutation {
        addTask(payload: TaskInput!): Task
        addTaskUsingAI(prompt: String!): AIResponse
        updateTaskById(payload: UpdateTaskInput, taskId: ID): Task
        deleteTaskById(taskId: ID): String
    }
`

const taskResolvers = {
    Query: {
        getTasks: async (parent, args, contextValue, info) => {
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

        addTaskUsingAI: async (parent, args, contextValue, info) => {
            const {prompt} = args
            const userId = "6b13fdd67d4bf16cc4f6ad49" // for temporary use

            const result = await Task.addTaskUsingAI(prompt)
            console.log(result);

            if(result.needsClarification){
                return result
            }
            
            if(result.action === "CREATE"){
                const savedTask =  await Task.addTask({
                    title: result.title,
                    dueDate: result.dueDate
                }, userId)

                return {
                    ...result,
                    task: savedTask
                }
            }

            if(result.action === "UPDATE"){
                // return await Task.updateTaskById()
            }

            throw new Error("Invalid AI Action")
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