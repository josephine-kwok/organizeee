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

export const noteTypeDefs = `#graphql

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

export const noteResolvers = {
    Query: {
        // ambil based on yg lagi login
        getNotes: async (parent, args, contextValue, info) => {
            const auth = await contextValue.authN()

            const noteData = await Note.getNotes(auth._id)
            return noteData

        }, 

        getNotesById: async (parent, args, contextValue, info) => {
            const auth = await contextValue.authN()
            const {noteId} = args

            const noteData = await Note.getNotesById(noteId, auth._id)
            return noteData
        }
    },

    Mutation: {
        addNote: async (parent, args, contextValue, info) => {
            const {payload} = args

            // need add authentication to get the user id (and also user details) -> later just change to one use auth
            const auth = await contextValue.authN()

            const newNote = await Note.addNote(payload, auth._id)
            return newNote
        },

        updateNote: async (parent, args, contextValue, info) => {
            const {payload, noteId} = args
            const auth = await contextValue.authN()

            await Note.updateNote(payload, noteId, auth._id)
            // schema mengembalikan Note, jadi ambil ulang datanya setelah update
            return await Note.getNotesById(noteId, auth._id)
        }, 

        deleteNote: async (parent, args, contextValue, info) => {
            const {noteId} = args
            const auth = await contextValue.authN()

            const deletedData = await Note.deleteNote(noteId, auth._id)
            console.log(deletedData);
            
            return deletedData
        }
    }
}