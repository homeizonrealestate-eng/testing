//import dependancies and file
const http=require('http');
const app=require('./app');
const server=http.createServer(app);
require('dotenv').config();
const port=process.env.port;
const mongoose=require("mongoose");
const database_url=process.env.database_url;
const HOST = "0.0.0.0";


//connect  to mongoDb database
mongoose.connect(database_url)
.then(()=>{
console.log("Database connected successfully")
})
.catch((err)=>{
    console.log(err.message)

});


//connect to server
server.listen(port,HOST,(err)=>{
    if(err){
        console.log(err)
    }
    console.log("The server is connected successfully at port number" + " "+`${port}`);
});