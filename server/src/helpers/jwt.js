import jwt from 'jsonwebtoken'
const secretKey = process.env.SECRET_KEY || "project"

export const signToken = (token) => {
    return jwt.sign(token, secretKey);
}

export const verifyToken = (token) => {
    return jwt.verify(token, secretKey);
}