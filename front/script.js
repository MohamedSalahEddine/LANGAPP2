import { calcAvg } from "./functions.js"
const idk = document.querySelector("#idk")
const ik = document.querySelector("#ik")
const learning = document.querySelector("#learning")

const container = document.querySelector(".container")
const pool = document.querySelector("#pool")
const word = document.querySelector("#word")
const translated = document.querySelector(".translated")
const input = document.querySelector("input")


let all_words;
let learning_words;
let current_word;


// console.log( localStorage.getItem("words"));

// document.addEventListener("")

async function init(){
    if(localStorage.getItem("words")?.length > 2){
        all_words = JSON.parse( localStorage.getItem("words"))
    }else{
        all_words = await loadWordsFromDB();
        localStorage.setItem("words", JSON.stringify(all_words))
    }
    if(all_words.length == 0){ 
        return
    }
    learning_words = all_words.filter(word => word.counter > 0 && word.counter <= 7)
    updateDisplay()
    nextWord();
    // console.log(all_words);
    
}

init()

function nextWord(){
    learning_words = all_words.filter(word => word.counter > 0 && word.counter <= 7)
    if(learning_words.length < 2) return
    const rand = Math.floor( Math.random() * learning_words.length )
    current_word = learning_words[rand]
    word.textContent = current_word.word
    translated.textContent = current_word.translated
    
}


async function extractDistinctWords(files) {
    const promises = [...files].map(file => {
        return new Promise(resolve => {
            const reader = new FileReader()
            reader.addEventListener("load", ()=>{                
                resolve(cleanStr(reader.result))
            })
            reader.readAsText(file)
        })
    })
    const all_words =  (await Promise.all(promises)).flat()
    return [...new Set(all_words)];
}



async function updateDisplay(){
    pool.textContent = `pool : ${all_words.length} words`
    const idk_num = all_words.filter(word => word.counter > 0 && word.counter < 7).length
    const learned  = all_words.filter(word => word.counter == 0).length
    const ik_num  = all_words.filter(word => word.counter == 0).length
    idk.textContent = `idk : ${idk_num}`
    ik.textContent = `Learned : ${learned}`
    learning.textContent = `I Know : ${ik_num}`    
    console.log(all_words);
}


async function loadWordsFromDB() {
    try{
        const res = await fetch("http://localhost:3000/getAllWords")
        const {wordsFromDB} = await res.json()
        return wordsFromDB;
    }catch(err){ 
        console.log(err);
    }
}

input.addEventListener("change", async function(e){ 
    try{
        const {files} = this
        const file_names = [...files].map(file => file.name).join("--<br>\n")
        const extractedDiscWords = await extractDistinctWords(files)
        await sendToInsertionCenter(extractedDiscWords, file_names)
        this.value = null
        await init()
    }catch(err){
        console.log(err);
    }
})




async function sendToInsertionCenter(words, file_names){
    try{
        const res = await fetch("http://localhost:3000/translate", {
            method:"POST",
            headers: {
                "Content-Type": "application/json"
            },
            body : JSON.stringify({  words, file_names })
        })
    
        const {loaded, nbr_of_inserts} = await res.json()
        displayTempMessage(`loaded ${loaded} Words, inserted ${nbr_of_inserts} words`)

    }catch(err){
        console.log(err);
    }

}

let timeoutId

function displayTempMessage(msg){
    const the_div = document.querySelector(".temp_message")
    the_div.classList.add("show")
    the_div.textContent = msg
    clearTimeout(timeoutId)
    timeoutId = setTimeout(()=>{
        the_div.textContent = ""
        the_div.classList.remove("show")

    }, 8000)

}


function cleanStr(str){
    return [...new Set([...str.matchAll(/[a-zA-Z’áéíóúüñÁÉÍÓÚÜÑ]+/g)].map(arr => arr[0].toLowerCase()))]
}

window.addEventListener("keydown", (e)=>{
    switch(e.key){
        case "ArrowUp":
            // current_word.counter = 0
            // learning_words = all_words.filter(word => word.counter > 0)
            // nextWord()
            // break;
            
        case "ArrowDown":
            break;

        case "ArrowLeft":
            current_word.counter--
            nextWord()
            break;

        case "ArrowRight":
            if(current_word.counter == 7){                
                current_word.counter = 0
                nextWord()
                break
            }
            current_word.counter--
            nextWord()
            // current_word.counter--
            // if(current_word.counter == 0){
            //     learning_words = all_words.filter(word => word.counter > 0)
            // }
            // nextWord()
            break;
        case " ":
            flip()
            break;
        default: console.log("not the right key");
        
    }
    updateDisplay()
    console.log(all_words.map(word => word.counter));
    
})


function flip(){
    document.querySelector(".translated")?.classList.toggle("blur")
}