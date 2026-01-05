const jwt=require('jsonwebtoken');
require('dotenv').config()
const security_key=process.env.security_key;
const verifyUserToken=async(req,res,next)=>{
    try{

    const authHeader=req.header("Authorization");
    if(!authHeader){
        return res.status(401).json({result:false,message:"Authorization token  is required"})
    }
    const token=authHeader.split(' ')[1];
    if(!token){
        res.status(401).json({result:false,message:"token formate is wrong"})
    }

    const decoded=jwt.verify(token,security_key);
     req.user=decoded;
    next();
}catch(err){
    res.status(500).json({result:false,message:err.message})
}
};
module.exports=verifyUserToken;
