export function calcAvg(arr){
    return (arr.reduce((total, obj) => {
        return total + JSON.stringify(obj).length
    }, 0 ) / arr.length) * 2
}


// only left or right clicks
// right (ik/learning) : if count == DEFAULT : set 0 and slide top else decrement 1
// left (idk) : decrement 1