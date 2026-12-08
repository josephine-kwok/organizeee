import { DB } from '@mongoloquent/core';
import { ObjectId } from 'mongodb';
import ai from '../config/gemini.js'


export default class Task {
    static getCollection() {
        const collection = DB.collection("tasks")
        return collection
    }

    static async getTasks(userId) {
        if (!ObjectId.isValid(userId)) throw new Error("Invalid user ID");
        const collection = this.getCollection()

        const user_id = new ObjectId(userId)

        const tasksData = await collection.where("userId", "=", user_id).get()
        return tasksData
    }

    static async addTask(payload, userId) {
        const { title, dueDate } = payload
        if (!ObjectId.isValid(userId)) throw new Error("Invalid user ID");
        const collection = this.getCollection()
        const user_id = new ObjectId(userId)

        if (typeof title !== "string" || !title.trim()) {
            throw new Error("Title required")
        }

        // validasi apakah object date memiliki tanggal yg valid
        if (isNaN(new Date(dueDate).getTime())) {
            throw new Error("Invalid due date")
        }

        const body = {
            title: title,
            status: "pending",
            dueDate: new Date(dueDate),
            reminderBefore: 30,
            userId: user_id
        }

        const newTask = await collection.insert(body)
        return {
            _id: newTask._id,
            ...body
        }
    }

    static async updateTaskById(payload, taskId, userId) {
        if (!ObjectId.isValid(taskId) || !ObjectId.isValid(userId)) {
            throw new Error("Invalid ID");
        }

        const collection = this.getCollection()
        const { title, dueDate, status } = payload

        const task_id = new ObjectId(taskId)
        const user_id = new ObjectId(userId)

        const updatedData = {}

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                throw new Error("Title required")
            }
            updatedData.title = title
        }

        if (dueDate !== undefined) {
            if (isNaN(new Date(dueDate).getTime())) {
                throw new Error("Invalid due date")
            }
            updatedData.dueDate = new Date(dueDate)

        }

        if (status !== undefined) {
            if (!["pending", "completed"].includes(status)) {
                throw new Error("Invalid task status")
            }
            updatedData.status = status
        }

        if (Object.keys(updatedData).length === 0) {
            throw new Error("No data to update")
        }

        const message = await collection.where("_id", "=", task_id).where("userId", "=", user_id).update(updatedData)
        return message
    }

    static async deleteTaskById(taskId, userId) {
        if (!ObjectId.isValid(taskId) || !ObjectId.isValid(userId)) {
            throw new Error("Invalid ID");
        }

        const collection = this.getCollection()

        const task_id = new ObjectId(taskId)
        const user_id = new ObjectId(userId)

        const deleteData = await collection.where("_id", "=", task_id).where("userId", "=", user_id).delete();
        if (!deleteData) throw new Error("Task not found")
        return "Successful delete task"
    }

    static async addTaskUsingAI(prompt) {
        try {
            const today = new Intl.DateTimeFormat("sv-SE", {
                timeZone: "Asia/Jakarta",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23"
            }).format(new Date()).replace(" ", "T") + ":00+07:00"

            const interaction = await ai.interactions.create({
                model: "gemini-3.5-flash",
                input: `
                You are an AI task management assistant.
                Understand the user's instructions. 

                Determine whether the user wants to: 
                1. CREATE a task.
                2. UPDATE an existing task.

                Rules:
                - A single prompt can contain multiple tasks.
                - Extract every task mentioned by the user.
                - Each task must have a title and dueDate.
                - The dueDate must follow current date and time ${today}.
                - If the user does not specify a due date for a task,
                    set needsClarification to true.
                - Do not invent dates.
                - Return all tasks inside the tasks array.
                - Return dueDate in ISO 8601 format.

                The dueDate is mandatory. 
                If the user does not specify a due date: 
                - Set needsClarification to true.
                - Ask the user to provide a due date.
                - Do not invent a date. 

                If the dueDate is available:
                - Set needsClarification to false.
                - Return the dueDate in ISO 8601 format. 
                
                User instruction: 
                ${prompt}
            `,

                response_format: {
                    type: "text",
                    mime_type: "application/json",
                    schema: {
                        type: "object",
                        properties: {
                            action: {
                                type: "string",
                                enum: ["CREATE", "UPDATE"]
                            },
                            tasks: {
                                type: "array",
                                items: {
                                    type: "object",
                                    properties: {
                                        title: {
                                            type: ["string"]
                                        },
                                        dueDate: {
                                            type: ["string"]
                                        },

                                    },
                                    required: ["title", "dueDate"],
                                    additionalProperties: false
                                }
                            },
                            needsClarification: {
                                type: "boolean"
                            },
                            message: {
                                type: "string"
                            }
                        },
                        required: ["action", "tasks", "needsClarification", "message"],
                        additionalProperties: false
                    }
                }
            });
            console.log(interaction.output_text);

            return JSON.parse(interaction.output_text)

        } catch (error) {
            console.error("AI Error:", error);
            throw error;

        }

    }

    static async updateTaskUsingAi(userId, prompt) {
        // ambil semua task milik user
        const tasks = await this.getTasks(userId)

        const today = new Intl.DateTimeFormat("sv-SE", {
            timeZone: "Asia/Jakarta",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).format(new Date()).replace(" ", "T") + ":00+07:00"

        const taskList = tasks.map(t => ({
            taskId: String(t._id),
            title: t.title,
            dueDate: t.dueDate,
            status: t.status
        }))

        const interaction = await ai.interactions.create({
            model: "gemini-3.5-flash",
            input: `
            You are an AI task management assistant. The user wants to UPDATE existing tasks.
            Current date and time: ${today}

            The user's existing tasks (JSON):
            ${JSON.stringify(taskList)}

            Rules:

            User instruction:
            ${prompt}
        `,
            response_format: {
                type: "text",
                mime_type: "application/json",
                schema: {
                    type: "object",
                    properties: {
                        tasks: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    taskId: { 
                                        type: ["string"] 
                                    },
                                    title: { 
                                        type: ["string"] 
                                    },
                                    dueDate: { 
                                        type: ["string"] 
                                    },
                                    status: { 
                                        type: ["string"] 
                                    }
                                },
                                required: ["taskId", "title", "dueDate", "status"],
                                additionalProperties: false
                            }
                        },
                        needsClarification: { type: "boolean" },
                        message: { type: "string" }
                    },
                    required: ["tasks", "needsClarification", "message"],
                    additionalProperties: false
                }
            }
        })
        const result = JSON.parse(interaction.output_text)

        if (result.needsClarification) {
            return { action: "UPDATE", ...result, tasks: [] }
        }

        if (result.tasks.length === 0) throw new Error("No task to update")

        // taskId dari AI harus sama dgn task milik user 
        const own = new Map(tasks.map(t => [String(t._id), t]))
        for (const t of result.tasks) {
            if (!t.taskId || !own.has(t.taskId)) throw new Error("Task not found")
        }

        // update tiap task
        const updatedTasks = await Promise.all(result.tasks.map(async (t) => {
            const payload = {}
            if (t.title) payload.title = t.title
            if (t.dueDate) payload.dueDate = t.dueDate
            if (t.status) payload.status = t.status

            await this.updateTaskById(payload, t.taskId, userId)

            const updated = { ...own.get(t.taskId), ...payload }
            if (payload.dueDate) updated.dueDate = new Date(payload.dueDate)

            return updated
        }))

        return { action: "UPDATE", ...result, tasks: updatedTasks }
    }
}