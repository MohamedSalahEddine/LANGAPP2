import {translate} from "@vitalets/google-translate-api"
import mysql from "mysql2/promise"
import express from "express"
import cors from "cors";


const app = express()

app.use(express.json())
app.use(cors())

app.post("/translate", async (req, res)=>{
    const {words, file_names} = req.body

    
    try{
        const nbr_of_inserts = await insertIntoDb(words, file_names)
        
        
        // res.send( {data : "hi"})   
        res.send( {loaded :words.length, nbr_of_inserts })   

    }catch(error){
        console.log(error);
        
    }
    
})


// async function getAllWords()


async function insertIntoDb(words, file_names){
    const pool = mysql.createPool({
        host:"localhost",
        user:"root",
        password: "",
        database:"langApp2"
    })

    
    try{
        const sql = `INSERT INTO list (title) values (?)`;
        const [{insertId}] = await pool.execute(sql, [file_names])

        const _2d_arr = words.map(word => [word, " ", 7, insertId])

        await pool.query(
            "INSERT IGNORE INTO words (word, translated, counter, list_id) VALUES ?",
            [_2d_arr]
        );

        const [[{nbr}]] = await pool.execute("SELECT Count(*) as nbr FROM words WHERE list_id = ?", [insertId]);
        
        // res.send( {
        //     loaded: words.length,
        //     inserted: nbr
        // })
        return  nbr

    }catch(err){
        console.log(err);
    }
    

}

app.listen(3000, ()=> console.log("app listening on port 3000"))


