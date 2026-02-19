// import {translate} from "@vitalets/google-translate-api"
import { translate } from "./test.js"
import {pool} from "./db.js"
import express from "express"
import cors from "cors";



const app = express()

app.use(express.json())
app.use(cors())

app.post("/translate", async (req, res)=>{
    const {words, file_names} = req.body
    try{
        const nbr_of_inserts = await insertIntoDb(words, file_names)
        res.send( {loaded :words.length, nbr_of_inserts })   
    }catch(error){
        console.log(error);
    }
})


app.get("/getAllWords", async (req, res)=>{
    try{
        const [resAllWords] =  await pool.query(`SELECT * FROM words`)
        // const [resAllWords] =  await pool.query(`SELECT id as i, word as w, translated as t, counter as c, lastDecrement as ld, list_id as l_i FROM words`)
        console.log(resAllWords.length+ " words retreived");
        res.send({wordsFromDB : resAllWords})
        
    }catch(err){
        console.log(err);
        
    }
})

// async function getAllWords()

async function insertIntoDb(words, file_names){
    try{
        const sql = `INSERT INTO list (title) values (?)`;
        const [{insertId}] = await pool.execute(sql, [file_names])

        const _2d_arr = []
        const translations = await translate(words)
        // console.log(translations);
        for(let i=0; i<words.length; i++){
            _2d_arr.push([words[i], translations[i], 7, insertId])
        }
        console.log(_2d_arr);
        
        await pool.query(
            "INSERT IGNORE INTO words (word, translated, counter, list_id) VALUES ?",
            [_2d_arr]
        );

        const [[{nbr}]] = await pool.execute("SELECT Count(*) as nbr FROM words WHERE list_id = ?", [insertId]);
        return  nbr

    }catch(err){
        console.log(err);
    }

}

app.listen(3000, ()=> console.log("app listening on port 3000"))


