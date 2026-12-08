import './dnsfix.js'
import 'dotenv/config' // -> this need to put on top of other (IF NOT WILL ERROR)

import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { userResolvers, userTypeDefs } from './src/schemas/userSchema.js';
import { authN } from './src/middleware/authentication.js';
import { habitResolvers, habitTypeDefs } from './src/schemas/habitSchema.js';
import { noteResolvers, noteTypeDefs } from './src/schemas/noteSchema.js';
import { taskResolvers, taskTypeDefs } from './src/schemas/taskSchema.js';
import { notificationResolvers, notificationTypeDefs } from './src/schemas/notifSchema.js';
import { startReminder } from './src/services/reminder.js';

const server = new ApolloServer({
    typeDefs: [userTypeDefs, habitTypeDefs, noteTypeDefs, taskTypeDefs, notificationTypeDefs],
    resolvers: [userResolvers, habitResolvers, noteResolvers, taskResolvers, notificationResolvers],
    introspection: true
});

const { url } = await startStandaloneServer(server, {
    listen: { port: process.env.PORT || 3000 },
    context: async({ req, res }) => {
        return {
            authN: () => authN(req, res)
        }
    }
});

console.log(`🚀  Server ready at: ${url}`);

startReminder();