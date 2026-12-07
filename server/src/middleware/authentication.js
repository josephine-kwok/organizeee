import { verifyToken } from "../helpers/jwt.js"
import { User } from "../models/user.js"

export const authN = async(req, res) => {
    const { authorization } = req.headers
    if (!authorization) throw new Error ('Unauthorized')

    const [authType, token] = authorization.split(" ")
    if (authType !== 'Bearer') throw new Error ('Unauthorized')
    if (!token) throw new Error ('Unauthorized')

    const payload = verifyToken(token)

    const user = await User.getUserById(payload._id)
    if (!user) throw new Error ('Unauthorized')
    
    return user
}