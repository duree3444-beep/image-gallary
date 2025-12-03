import mongoose from "mongoose";

const mongodb_uri = process.env.MONGODB_URI
const options = { dbName: process.env.DB_NAME};

export async function connectDB(){
    try{
        await mongoose.connect(mongodb_uri, options);
        console.log("Mongodb 연결 성공");
    }catch(error){
        console.log("Mongodb 연결 실패 : ", error);
        process.exit(1);
    }
    
}
