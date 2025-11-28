import {translate} from "@vitalets/google-translate-api"
import mysql from "mysql2/promise"
import express from "express"
import cors from "cors";


const app = express()

app.use(express.json())
app.use(cors())

app.post("/translate", async (req, res)=>{
    const {words, file_names} = req.body
    // console.log(toTranslate);
    // console.log("received in the back", words.length);
    
    try{
        insertIntoDb(words, file_names)
        
        
        res.send({data : `translated text ${parseInt(Math.random()*10)}`})   

    }catch(error){
        console.log(error);
        
    }
    
})



async function insertIntoDb(words, file_names){
    const pool = mysql.createPool({
        host:"localhost",
        user:"root",
        password: "",
        database:"langApp2"
    })

    // console.log(_2d_arr.length);
    
    try{
        const sql = `INSERT INTO list (title) values (?)`;
    
        const [listInsertionResult] = await pool.execute(sql, [file_names])

        const {insertId} = listInsertionResult;

        const _2d_arr = words.map(word => [word, " ", 7, insertId])


        await pool.query(
            "INSERT IGNORE INTO words (word, translated, counter, list_id) VALUES ?",
            [_2d_arr]
        );


        const [words_result] = await pool.query("SELECT * FROM words");
        const db_words = words_result.map(obj => obj.word)
        console.log(words_result);
        // let str = ""
        // for(let w of words){
        //     if(!db_words.includes(w)){
        //         str += `,"${w}"`;   
        //     }
        // }
        // console.log(str);
        

    }catch(err){
        console.log(err);
    }
    

}

app.listen(3000, ()=> console.log("app listening on port 3000"))


