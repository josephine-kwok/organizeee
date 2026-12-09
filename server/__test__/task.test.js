import { jest } from "@jest/globals"; 
import { DB } from "@mongoloquent/core";
import { ObjectId } from "mongodb";

import ai from "../src/config/gemini.js";
import Task from "../src/models/Task.js";
import { User } from "../src/models/user.js";

let userId;

beforeAll(async () => {
    console.log("Database:", process.env.MONGOLOQUENT_DATABASE_NAME);
    const existingUser = await User.getCollection()
        .where("email", "=", "testuser@example.com")
        .first();

    if (existingUser) {
        await User.getCollection().where("_id", "=", existingUser._id).delete();
    }

    const user = await User.register({
        name: "Test User",
        email: "testuser@example.com",
        password: "test123"
    });

    const createdUser = await User.getCollection()
        .where("email", "=", "testuser@example.com")
        .first();

    userId = createdUser._id;
});

afterAll(async () => {
    if (userId) {
        // Delete tasks yang dibuat user
        await DB.collection("tasks").where("userId", "=", userId).delete();

        // Delete testing user
        await DB.collection("users").where("_id", userId).delete();
    }
});

async function createTask(title = "Learn JavaScript") {
    return await Task.addTask({title,dueDate: "2026-12-15T09:00:00+07:00"},userId);
}

// getTasks
describe("getTasks()", () => {
    test("Should return tasks belonging to user", async () => {
        await createTask("Learn JavaScript");

        const result = await Task.getTasks(userId);

        expect(result.length).toBeGreaterThan(0);
        expect(result[0].userId.toString()).toBe(userId.toString());
    });

    test("Should return empty array if user has no tasks", async () => {
        const anotherUserId = new ObjectId();

        const result = await Task.getTasks(anotherUserId);
        expect(result).toEqual([]);
    });

    test("Should throw error if user ID is invalid", async () => {
        await expect(Task.getTasks("invalid-id")).rejects.toThrow("Invalid user ID");
    });
});

// addTask
describe("addTask()", () => {
    test("Should create task successfully", async () => {
        const payload = { title: "Learn React", dueDate: "2026-12-16T09:00:00+07:00" };

        const result = await Task.addTask(payload, userId);

        expect(result).toBeDefined();
        expect(result._id).toBeDefined();
        expect(result.title).toBe("Learn React");
        expect(result.status).toBe("pending");
        expect(result.reminderBefore).toBe(30);
        expect(result.userId.toString()).toBe(userId.toString());
    });

    test("Should throw error if user ID is invalid", async () => {
        await expect(Task.addTask( { title: "Test", dueDate: "2026-12-15" }, "invalid-id")).rejects.toThrow("Invalid user ID");
    });

    test("Should throw error if title is empty", async () => {
        await expect(Task.addTask({ title: " ", dueDate: "2026-12-15" },userId)).rejects.toThrow("Title required");
    });

    test("Should throw error if title is not a string", async () => {
        await expect(Task.addTask({ title: 123, dueDate: "2026-12-15" },userId)).rejects.toThrow("Title required");
    });

    test("Should throw error if dueDate is invalid", async () => {
        await expect( Task.addTask({ title: "Test", dueDate: "invalid-date" },userId)).rejects.toThrow("Invalid due date");
    });
});

// update task
describe("updateTaskById()", () => {
    test("Should update task title successfully", async () => {
        const task = await createTask();

        const result = await Task.updateTaskById({ title: "Learn Node.js" }, task._id,userId);
        expect(result.title).toBe("Learn Node.js");
    });

    test("Should update task dueDate successfully", async () => {
        const task = await createTask();

        const result = await Task.updateTaskById({ dueDate: "2026-12-20T10:00:00+07:00" }, task._id,userId);

        expect(new Date(result.dueDate).toISOString())
            .toBe(new Date("2026-12-20T10:00:00+07:00").toISOString());
    });

    test("Should update task status successfully", async () => {
        const task = await createTask();

        const result = await Task.updateTaskById({ status: "completed" },task._id,userId);
        expect(result.status).toBe("completed");
    });

    test("Should throw error if task ID is invalid", async () => {
        await expect(Task.updateTaskById({ title: "Updated" },"invalid-id",userId)).rejects.toThrow("Invalid ID");
    });

    test("Should throw error if title is empty", async () => {
        const task = await createTask();

        await expect(Task.updateTaskById({ title: " " },task._id,userId)).rejects.toThrow("Title required")});

    test("Should throw error if dueDate is invalid", async () => {
        const task = await createTask();

        await expect(Task.updateTaskById({ dueDate: "invalid-date" },task._id, userId)).rejects.toThrow("Invalid due date")});

    test("Should throw error if status is invalid", async () => {
        const task = await createTask();

        await expect(Task.updateTaskById({ status: "cancelled" },task._id,userId)).rejects.toThrow("Invalid task status")});


    test("Should throw error if task does not exist", async () => {
        const fakeTaskId = new ObjectId();

        await expect(Task.updateTaskById({ title: "Updated" },fakeTaskId,userId)).rejects.toThrow("Task not found")});
});


// delete task
describe("deleteTaskById()", () => {
    test("Should delete task successfully", async () => {
        const task = await createTask();

        const result = await Task.deleteTaskById(task._id,userId);
        expect(result).toBe("Successful delete task");

        const tasks = await Task.getTasks(userId);
        expect(tasks.find( item => item._id.toString() === task._id.toString())).toBeUndefined();
    });

    test("Should throw error if task ID is invalid", async () => {
        await expect(Task.deleteTaskById("invalid-id", userId)).rejects.toThrow("Invalid ID")});

    test("Should throw error if task does not exist", async () => {
        const fakeTaskId = new ObjectId();

        await expect(Task.deleteTaskById(fakeTaskId, userId)).rejects.toThrow("Task not found")});
});


// AI 
describe("addTaskUsingAI()", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("Should generate CREATE task response", async () => {
        const mockResponse = {
            action: "CREATE",
            tasks: [
                {
                    title: "Learn React",
                    dueDate: "2026-12-15T09:00:00+07:00"
                }
            ],
            needsClarification: false,
            message: "Task created successfully"
        };

        jest.spyOn(ai.interactions, "create")
            .mockResolvedValue({
                output_text: JSON.stringify(mockResponse)
            });

        const result = await Task.addTaskUsingAI(
            "Create a task to learn React on December 15",
            []
        );

        expect(result.action).toBe("CREATE");
        expect(result.tasks).toHaveLength(1);
        expect(result.tasks[0].title).toBe("Learn React");
        expect(result.needsClarification).toBe(false);
    });

    test("Should return clarification response", async () => {
        const mockResponse = {
            action: "CREATE",
            tasks: [],
            needsClarification: true,
            message: "Please provide a due date"
        };

        jest.spyOn(ai.interactions, "create")
            .mockResolvedValue({
                output_text: JSON.stringify(mockResponse)
            });

        const result = await Task.addTaskUsingAI("Create a task to learn React", []);

        expect(result.needsClarification).toBe(true);
        expect(result.tasks).toEqual([]);
    });

    test("Should generate UPDATE task response", async () => {
        const mockResponse = {
            action: "UPDATE",
            tasks: [
                {
                    taskId: new ObjectId().toString(),
                    title: "Learn Advanced React"
                }
            ],
            needsClarification: false,
            message: "Task updated"
        };

        jest.spyOn(ai.interactions, "create")
            .mockResolvedValue({
                output_text: JSON.stringify(mockResponse)
            });

        const result = await Task.addTaskUsingAI(
            "Change my React task title",
            [
                {
                    _id: new ObjectId(),
                    title: "Learn React",
                    dueDate: new Date("2026-12-15")
                }
            ]
        );

        expect(result.action).toBe("UPDATE");
        expect(result.tasks[0].title).toBe("Learn Advanced React");
    });

    test("Should throw error if Gemini API fails", async () => {
        jest.spyOn(ai.interactions, "create")
            .mockRejectedValue(new Error("Gemini API error"));

        await expect(
            Task.addTaskUsingAI("Create a task", [])
        ).rejects.toThrow("Gemini API error");
    });
});