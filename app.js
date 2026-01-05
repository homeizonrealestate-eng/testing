//import dependencies and folders
const express=require('express');
const app=express();
const adminRouter=require('./routers/adminRouter');
const userRouter=require("./routers/userRouter");
const path=require('path');


const {
    corsMiddleware,
    errorHandlerMiddleware,
}=require("./middlewares/middleware");



//use app
app.use(express.json());
app.use("/uploads",express.static(path.join(__dirname,'uploads')));
app.use("/python/uploads",express.static(path.join(__dirname,"python", "uploads")));
app.use(express.urlencoded({extended:true}));
app.use(corsMiddleware);

app.use("/admin/api",adminRouter);
app.use("/user/api",userRouter);


app.use(errorHandlerMiddleware);

//exports app
module.exports=app;