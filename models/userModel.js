//import dependencies
const mongoose=require("mongoose");
//user scheam
const userSchema=new mongoose.Schema({
    fullName:{
      type:String,
    },
    email:String,
    password:String,
    profile:{
      type:String,
     
    },
    phone:String,
    otp:Number,
    country:String,
    state:String,
    fcmId:String,
    actStatus:{
      type:Boolean,
      default:0
    },
    notiStatus:{
      type:Boolean,
      default:0
    },
    aprStatus:{
      type:Boolean,
      default:0
    },
    type:{
      type:String,
      default:"user"
    },

},{timestamps:true});

const imageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user", 
    required: true,
  },
  images: [
    {
      type: String,
      required: true,
    },
  ],
  type:{
        type:String,
        default:"2d"
    },
},{
    timestamps: true, 
  });


const buySubscriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true
  },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'subscriptions', 
    required: false
  },
  
  startDate: {
    type: String,
    required: true
  },
  planType: {
    type: String,
    required: false
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled'],
    default: 'active'
  },
  paymentMethod: {
    type: String,
    enum: ['card', 'upi', 'wallet', 'netbanking', 'cod'],
    default: 'card'
  },
  type: {
    type: String,
    
  },
  transactionId: {
    type: String
  }
}, {
  timestamps: true
});



const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    required: true
  },
  planId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "subscriptions", 
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "INR",
  },
  paymentMethod: {
    type: String,
    enum: ["card", "upi", "wallet", "netbanking", "cod"],
    required: true,
  },
  transactionType: {
    type: String,
    enum: ["debit", "credit", "refund"],
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "success", "failed", "cancelled"],
    default: "pending",
  },
  providerTransactionId: {
    type: String, 
    default: null,
  },
  transactionDate: {
    type: Date,
    default: Date.now,
  },
  notes: {
    type: String,
    default: "",
  },
 
}, { timestamps: true });



const saveImageSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },
    imageUrl: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['2d', '3d'],
      default:'2d',
    },
  },
  {
    timestamps: true, 
  }
);








const userModel=mongoose.model('user',userSchema);
const imageModel = mongoose.model("image", imageSchema);
const buySubscriptionModel= mongoose.model('buySubscription', buySubscriptionSchema);
const transactionModel=mongoose.model("Transaction", transactionSchema);
const saveImageModel = mongoose.model('saveImage', saveImageSchema);


//module.exports
module.exports={
    userModel,
    imageModel,
    buySubscriptionModel,
    transactionModel,
    saveImageModel,
};