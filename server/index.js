import dns from 'node:dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])
import 'dotenv/config' // -> this need to put on top of other (IF NOT WILL ERROR)

import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { userResolvers, userTypeDefs } from './src/schemas/userSchema.js';
import { authN } from './src/middleware/authentication.js';
import { habitResolvers, habitTypeDefs } from './src/schemas/habitSchema.js';

const server = new ApolloServer({
    typeDefs:[userTypeDefs, habitTypeDefs],
    resolvers: [userResolvers, habitResolvers],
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