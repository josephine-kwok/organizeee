import { DB } from '@mongoloquent/core';
import { ObjectId } from 'mongodb';

export default class Note {
    static getCollection() {
        const collection = DB.collection("notes")
        return collection
    }

    static async getNotes(userId) {
        if (!ObjectId.isValid(userId)) throw new Error("Invalid user ID");
        const collection = this.getCollection()

        const user_id = new ObjectId(userId)

        const noteData = await collection.where("userId", "=", user_id).get()
        return noteData
    }

    static async getNotesById(noteId, userId) {
        if (!ObjectId.isValid(noteId)) throw new Error("Invalid note ID")
        if (!ObjectId.isValid(userId)) throw new Error("Invalid user ID")
        const collection = this.getCollection()

        const note_id = new ObjectId(noteId)
        const user_id = new ObjectId(userId)

        const data = await collection.where("_id", "=", note_id).where("userId", "=", user_id).first();
        return data
    }

    static async addNote(payload, userId) {
        if (!ObjectId.isValid(userId)) throw new Error("Invalid user ID")
        const collection = this.getCollection()

        const { title, content } = payload
        if (typeof title !== "string" || !title.trim()) throw new Error("Title required")

        const user_id = new ObjectId(userId)

        const body = {
            title,
            content,
            userId: user_id
        }

        const newNote = await collection.insert(body)
        return {
            _id: newNote._id,
            ...body
        }
    }

    static async updateNote(payload, noteId, userId) {
        if (!ObjectId.isValid(noteId) || !ObjectId.isValid(userId)) {
            throw new Error("Invalid ID");
        }

        const collection = this.getCollection()
        const { title, content } = payload

        const note_id = new ObjectId(noteId)
        const user_id = new ObjectId(userId)

        const updatedData = {}

        if (title !== undefined) {
            if (typeof title !== "string" || !title.trim()) {
                throw new Error("Title required")
            }
            updatedData.title = title
        }

        if (content !== undefined) {
            updatedData.content = content
        }

        if (Object.keys(updatedData).length === 0) {
            throw new Error("No data to update")
        }

        const message = await collection.where("_id", "=", note_id).where("userId", "=", user_id).update(updatedData)
        return message
    }

    static async deleteNote(noteId, userId) {
        if (!ObjectId.isValid(noteId) || !ObjectId.isValid(userId)) {
            throw new Error("Invalid ID");
        }

        const collection = this.getCollection()

        const note_id = new ObjectId(noteId)
        const user_id = new ObjectId(userId)

        const deleteData = await collection.where("_id", "=", note_id).where("userId", "=", user_id).delete();
        if (!deleteData) throw new Error("Note not found")
        return "Successful delete note"

    }
}