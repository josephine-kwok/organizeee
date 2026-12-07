import { User } from "../models/user.js"

export const userTypeDefs = `
    type User {
        _id: ID
        name: String
        email: String
        password: String
    }

    type Query {
        getUserById(userId: ID): User
        getProfile: User
    }

    input UserInput {
        name: String
        email: String
        password: String
    }

    input LoginInput {
        email: String
        password: String
    }

    type Mutation {
        register(newUser: UserInput!): String
        login(payload: LoginInput!): String
    }
`
export const userResolvers = {
    Query: {
        getUserById: async(_, args) => {
            const {userId} = args
            const user = await User.getUserById(userId)

            return user
        },
        getProfile: async(_, args, contextValue) => {
            const auth = await contextValue.authN()
            const userLogin = await User.getUserById(auth._id)

            return userLogin
        }
    },
    Mutation: {
        register: async(_, args) => {
            const {name, email, password} = args.newUser
            const user = await User.register({name, email, password})

            return user
        },
        login: async(_, args) => {
            const {email, password} = args.payload
            const user = await User.login({email, password}) 

            return user
        }
    }
}