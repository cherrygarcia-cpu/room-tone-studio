import worklet from "virtual:worklet"
import {drawDoor} from "./door.js"
import {start} from "./app.js"
try {drawDoor()} catch (e) {console.warn(e)}
start(worklet)
