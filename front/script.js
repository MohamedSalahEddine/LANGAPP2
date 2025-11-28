const container = document.querySelector(".container")
const pool = document.querySelector("#pool")
const word = document.querySelector("#word")
const translated = document.querySelector(".translated")
const input = document.querySelector("input")

input.addEventListener("change", async function(){
    let distinct_words = []
    const {files} = this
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
    distinct_words = [...new Set(all_words)];
    
    pool.innerHTML = `loaded: ${distinct_words.length} words`
    console.log(files[0]);
    const file_names = [...files].map(file => file.name).join("--<br>\n")
    console.log("sent from front ", distinct_words.length);
    
    sendToInsertionCenter(distinct_words, file_names)
})




async function sendToInsertionCenter(words, file_names){

    const res = await fetch("http://localhost:3000/translate", {
        method:"POST",
        headers: {
            "Content-Type": "application/json"
        },
        body : JSON.stringify({  words, file_names })
    })

    const {data} = await res.json()
    translated.textContent = data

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