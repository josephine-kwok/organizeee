import { DB } from "@mongoloquent/core";
import { ObjectId } from "mongodb";
import { User } from "../src/models/user.js";
import Note from "../src/models/Note.js";

let userId;

beforeAll(async () => {
    console.log("Database:", process.env.MONGOLOQUENT_DATABASE_NAME);
    const existingUser = await User.getCollection().where("email", "=", "testuser@example.com").first();

    if (existingUser) {
        await User.getCollection().where("_id", "=", existingUser._id).delete()
    }

    const user = await User.register({
        name: "Test User",
        email: "testuser@example.com",
        password: "test123"
    });

    const createdUser = await User.getCollection().where("email", "=", "testuser@example.com").first();
    userId = createdUser._id.toString();
});

afterAll(async () => {
    if (userId) {
        await DB.collection("notes").where("userId", "=", new ObjectId(userId)).delete();
        await DB.collection("users").where("_id", "=", new ObjectId(userId)).delete();
    }
});

async function createNote(title = "Learn JavaScript") {
    return await Note.addNote({title, content: "This is a test note"},userId)}

// get notes
describe("getNotes()", () => {
    test("Should return notes belonging to user", async () => {
        await createNote("Learn JavaScript");

        const result = await Note.getNotes(userId);

        expect(result.length).toBeGreaterThan(0);
        expect(result[0].userId.toString()).toBe(userId);
    });

    test("Should return empty array if user has no notes", async () => {
        const anotherUserId = new ObjectId().toString();

        const result = await Note.getNotes(anotherUserId);
        expect(result).toEqual([]);
    });

    test("Should throw error if user ID is invalid", async () => {
        await expect(Note.getNotes("invalid-id")).rejects.toThrow("Invalid user ID")
    });
});

// get notes by id
describe("getNotesById()", () => {

    test("Should return note by ID successfully", async () => {
        const note = await createNote();

        const result = await Note.getNotesById(note._id,userId);

        expect(result).toBeDefined();
        expect(result.title).toBe("Learn JavaScript");
        expect(result.userId.toString()).toBe(userId);
    });

    test("Should return null if note does not exist", async () => {
        const fakeNoteId = new ObjectId().toString();

        const result = await Note.getNotesById(fakeNoteId,userId);
        expect(result).toBeNull();
    });

    test("Should not return another user's note", async () => {
        const note = await createNote();

        const anotherUserId = new ObjectId().toString();
        const result = await Note.getNotesById(note._id, anotherUserId);

        expect(result).toBeNull();
    });

    test("Should throw error if note ID is invalid", async () => {
        await expect(Note.getNotesById("invalid-id", userId)).rejects.toThrow("Invalid note ID")
    });
});

// add note
describe("addNote()", () => {

    test("Should create note successfully", async () => {
        const payload = {
            title: "Learn React",
            content: "Study React fundamentals"
        };

        const result = await Note.addNote(payload, userId);

        expect(result).toBeDefined();
        expect(result._id).toBeDefined();
        expect(result.title).toBe("Learn React");
        expect(result.content).toBe("Study React fundamentals");
        expect(result.userId.toString()).toBe(userId);
    });

    test("Should throw error if user ID is invalid", async () => {
        await expect( Note.addNote({title: "Test", content: "Test content"}, "invalid-id")).rejects.toThrow("Invalid user ID")
    });

    test("Should throw error if title is empty", async () => {
        await expect(Note.addNote({title: " ", content: "Test content"}, userId)).rejects.toThrow("Title required")
    });

    test("Should throw error if title is not a string", async () => {
        await expect(Note.addNote({title: 123, content: "Test content"},userId)).rejects.toThrow("Title required")
    });
});

// update note
describe("updateNote()", () => {

    test("Should update note title successfully", async () => {
        const note = await createNote();

        await Note.updateNote({ title: "Learn Node.js" },note._id,userId)

        const result = await Note.getNotesById(note._id, userId);
        expect(result.title).toBe("Learn Node.js");
    });

    test("Should update note content successfully", async () => {
        const note = await createNote();

        await Note.updateNote({ content: "Updated content" }, note._id, userId)

        const result = await Note.getNotesById(note._id,userId);
        expect(result.content).toBe("Updated content");
    });

    test("Should update title and content simultaneously", async () => {
        const note = await createNote();

        await Note.updateNote({title: "New Title",content: "New Content"},note._id, userId)

        const result = await Note.getNotesById(note._id, userId);

        expect(result.title).toBe("New Title");
        expect(result.content).toBe("New Content");
    });

    test("Should throw error if note ID is invalid", async () => {
        await expect( Note.updateNote({ title: "Updated" }, "invalid-id",userId)).rejects.toThrow("Invalid ID")
    });

    test("Should throw error if user ID is invalid", async () => {
        const note = await createNote();

        await expect(Note.updateNote({ title: "Updated" }, note._id, "invalid-id")).rejects.toThrow("Invalid ID")
    });

    test("Should throw error if title is empty", async () => {
        const note = await createNote();

        await expect( Note.updateNote({ title: " " },note._id, userId)).rejects.toThrow("Title required")
    });
});

// delete note
describe("deleteNote()", () => {

    test("Should delete note successfully", async () => {
        const note = await createNote();

        const result = await Note.deleteNote(note._id,userId);
        expect(result).toBe("Successful delete note");

        const deletedNote = await Note.getNotesById(note._id,userId);
        expect(deletedNote).toBeNull();
    });

    test("Should throw error if note ID is invalid", async () => {
        await expect(Note.deleteNote("invalid-id", userId)).rejects.toThrow("Invalid ID")
    });

    test("Should throw error if user ID is invalid", async () => {
        const note = await createNote();

        await expect(Note.deleteNote(note._id, "invalid-id")).rejects.toThrow("Invalid ID")
    });

    test("Should throw error if note does not exist", async () => {
        const fakeNoteId = new ObjectId().toString();

        await expect(Note.deleteNote(fakeNoteId, userId)).rejects.toThrow("Note not found")
    });
});