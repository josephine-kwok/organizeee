import bcrypt from 'bcryptjs'

export const hashPassword = (pass) => {
    return bcrypt.hashSync(pass, 10)
}

export const comparePassword = (pass, hash) => {
    return bcrypt.compareSync(pass, hash);
}

