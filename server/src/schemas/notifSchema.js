import Notification from "../models/notif.js"

export const notificationTypeDefs = `#graphql
    type Notification {
        _id: ID
        type: String
        title: String
        message: String
        refId: ID
        isRead: Boolean
        createdAt: String
    }

    type Query {
        getNotifications: [Notification]
    }

    type Mutation {
        readNotification(notificationId: ID!): String
        readAllNotifications: String
        createTestNotification(title: String!, message: String!, type: String): Notification
    }
`

export const notificationResolvers = {
    Query: {
        getNotifications: async (_, args, contextValue) => {
            const auth = await contextValue.authN()
            const notif =  await Notification.getNotifications(auth._id)

            return notif
        }
    },
    Mutation: {
        readNotification: async (_, args, contextValue) => {
            const auth = await contextValue.authN()
            const {notificationId} = args
            const notif = await Notification.readNotif(notificationId, auth._id)

            return notif
        },
        readAllNotifications: async (_, args, contextValue) => {
            const auth = await contextValue.authN()
            const notif = await Notification.markAllAsRead(auth._id)

            return notif
        },
        // server only, client ga ush pake ini
        createTestNotification: async (_, args, contextValue) => {
            const auth = await contextValue.authN()
            const { title, message, type } = args

            return await Notification.createOnce({
                userId: auth._id,              // selalu user yang login, bukan dari input
                type: type || 'habit',
                title,
                message,
                refId: null,
                dedupeKey: `test:${auth._id}:${Date.now()}`   // unik tiap panggilan
            })
        }
    }
}