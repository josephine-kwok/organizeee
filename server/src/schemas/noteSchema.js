/**
DB: 
id : objectId
title : varchar
content: text
UserId : objectId

C R U D

    type User {
        _id: ID
        name: String
        email: String
        password: String
    }
 */

import Note from "../models/Note.js";

const noteTypeDefs = `#graphql

    type Note {
        _id: ID!
        title: String!
        content: String
        userId: ID!
    }

    input NoteInput {
        title: String!
        content: String
    }

    type Query {
        getNotes: [Note]
        getNotesById(noteId: ID): Note
    }

    type Mutation {
        addNote(payload: NoteInput): Note
        updateNote(payload: NoteInput, noteId: ID): Note
        deleteNote(noteId: ID): String
    }

`;

const noteResolvers = {
    Query: {
        // ambil based on yg lagi login
        getNotes: async (parent, args, contextValue, info) => {
            // sementara pakai userId manual terlebih dahulu
            const userId = "6b12e75cfb064a0349292c9c"

            const noteData = await Note.getNotes(userId)
            return noteData

        }, 

        getNotesById: async (parent, args, contextValue, info) => {
            // sementara pakai userId manual terlebih dahulu
            const userId = "6b12e75cfb064a0349292c9c"
            const {noteId} = args

            const noteData = await Note.getNotesById(noteId, userId)
            return noteData
        }
    },

    Mutation: {
        addNote: async (parent, args, contextValue, info) => {
            const {payload} = args

            // need add authentication to get the user id (and also user details) -> later just change to one use auth
            const userId = "6b12e75cfb064a0349292c9c"

            const newNote = await Note.addNote(payload, userId)
            return newNote
        },

        updateNote: async (parent, args, contextValue, info) => {
            const {payload, noteId} = args
            const userId = "6b12e75cfb064a0349292c9c"

            await Note.updateNote(payload, noteId, userId)
            // schema mengembalikan Note, jadi ambil ulang datanya setelah update
            return await Note.getNotesById(noteId, userId)
        }, 

        deleteNote: async (parent, args, contextValue, info) => {
            const {noteId} = args
            const userId = "6b12e75cfb064a0349292c9c"

            const deletedData = await Note.deleteNote(noteId, userId)
            console.log(deletedData);
            
            return deletedData
        }
    }
}

export {noteTypeDefs, noteResolvers}