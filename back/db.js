import mysql from "mysql2/promise"
import dotenv from "dotenv"
dotenv.config()

export const pool = mysql.createPool({
    host: process.env.HOST,
    user: process.env.USER,
    password: process.env.PW,
    database: process.env.DB
})