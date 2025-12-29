import {GoogleGenAI} from '@google/genai';
import {config} from 'dotenv';
import {SYSTEM_PROMPT} from './prompt.js';
import terminal from 'readline-sync';

config();
const api_key = process.env.GEMINI_API;
const weather_key = process.env.WEATHER_KEY;
const ai = new GoogleGenAI({apiKey: api_key});

async function getWeatherDetail(cityName) {
    try {
        const response = await fetch(`http://api.weatherapi.com/v1/current.json?q=${cityName}&key=${weather_key}`);
        const result = await response.json();
        return result.current.temp_c;
    } catch(err) {
        console.log("Error occured : " , err);
    }
}

let tools = {
    'getWeatherDetail' : getWeatherDetail
}

let messages = []

async function main() {
    while(true) {
        const query = terminal.question(">> ");
        messages.push({type : "user", query: query});
        while(true) {
            const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: JSON.stringify(messages),
            config : {
                systemInstruction: SYSTEM_PROMPT
            }
        });
        const result = JSON.parse(response.text);
        // console.log("\n\n-------------------- START AI -------------------");
        // console.log(result);
        // console.log("-------------------- END AI -------------------\n\n");
        if(result.type == "output") {
            console.log(result.response);
            break;
        } else if(result.type == "action") {
            const fn = tools[result.tool];
            const observation = await fn(result.cityName);
            messages.push({ type: 'observation', degree: observation })
        }
        messages.push(result);
        }
    }
}
main()