const container = document.querySelector(".container")
const pool = document.querySelector("#pool")
const word = document.querySelector("#word")
const translated = document.querySelector(".translated")
const input = document.querySelector("input")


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


async function loadWordsFromDB() {
    try{
        const res = fetch("http://localhost:3000/getAllWords")
        console.log(res);
        
    }catch(err){

    }
}

input.addEventListener("change", async function(e){ 
    try{
        const {files} = this
        const file_names = [...files].map(file => file.name).join("--<br>\n")
        const extractedDiscWords = await extractDistinctWords(files)
        sendToInsertionCenter(extractedDiscWords, file_names)
        this.value = null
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
            console.log("up");
            break;
        case "ArrowDown":
            flip()
            break;
        case "ArrowLeft":
            flip()
            break;
        case "ArrowRight":
            flip()
            pickWord()
            console.log("right");
            break;
        case " ":
            flip()
            break;
        default: console.log("not the right key");
        
    }
    // console.log(e.key);
    
})


function flip(){
    document.querySelector(".translated")?.classList.toggle("blur")
}