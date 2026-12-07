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

    type AIResponse {
        action: String
        needsClarification: Boolean
        message: String
        tasks: [Task]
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
        addTaskUsingAI(prompt: String!): AIResponse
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

        addTaskUsingAI: async (parent, args, contextValue, info) => {
            const {prompt} = args
            const auth = await contextValue.authN()

            const result = await Task.addTaskUsingAI(prompt)
            console.log(result);

            if(result.needsClarification){
                return result
            }

            if(result.action === "CREATE"){
                // promise.all untuk menyimpan banyak task
                const savedTask =  await Promise.all(
                    result.tasks.map((task) => {
                        return Task.addTask(task, auth._id)
                    })
                )

                return {
                    ...result,
                    tasks: savedTask
                }
            }

            if(result.action === "UPDATE"){
                // return await Task.updateTaskById()
            }

            throw new Error("Invalid AI Action")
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