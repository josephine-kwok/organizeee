import 'dotenv/config' // -> this need to put on top of other (IF NOT WILL ERROR)

import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { noteResolvers, noteTypeDefs } from './src/schemas/noteSchema.js';
import { taskResolvers, taskTypeDefs } from './src/schemas/taskSchema.js';

const server = new ApolloServer({
    typeDefs:[noteTypeDefs, taskTypeDefs],
    resolvers: [noteResolvers, taskResolvers],
    introspection: true
});

const { url } = await startStandaloneServer(server, {
    listen: { port: process.env.PORT || 3000 },
    // context: async ({req, res}) => {
    //     // console.log(req.headers);

    //     return {
    //         authN: () => authN(req, res)
    //     }
    // }
});

console.log(`🚀  Server ready at: ${url}`);