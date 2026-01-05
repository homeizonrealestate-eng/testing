
require("dotenv").config()
//const bcrypt=require('bcrypt');
const securect_key=process.env.securect_key;
const jwt=require("jsonwebtoken")
const mongoose=require('mongoose');

const {
    subscriptionModel,
    faqModel,
    aboutModel,
    contactModel,
    quickNoteModel,
    termsAndCondictionModel,
}=require(".././models/adminModel");
const {
    userModel,
    buySubscriptionModel,
    transactionModel,
    saveImageModel,
}=require(".././models/userModel");



const createSubscription = async (req, res) => {
  try {
    const { planName, type, monthly, yearly } = req.body;

    if (!planName || !type) {
      return res.status(400).json({
        success: false,
        message: "planName and type are required",
      });
    }

    // Check if a subscription with same planName and type exists
    const existingSubscription = await subscriptionModel.findOne({ planName, type });

    if (existingSubscription) {
      const updatedSubscription = await subscriptionModel.findOneAndUpdate(
        { planName, type },
        { $set: { monthly, yearly } },
        { new: true }
      );

      return res.status(200).json({
        success: true,
        message: "Subscription updated successfully",
        data: updatedSubscription,
      });
    }

    const newSubscription = await subscriptionModel.create({
      planName,
      type,
      monthly,
      yearly,
    });

    return res.status(200).json({
      success: true,
      message: "Subscription created successfully",
      data: newSubscription,
    });

  } catch (error) {
    console.error("Create Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


const subscriptionList = async (req, res) => {
  try {
    
    // Check if a subscription with same planName and type exists
    const existingSubscription = await subscriptionModel.find({});
      return res.status(200).json({
        success: true,
        message: "Subscription list got successfully",
        data: existingSubscription,
      });
  } catch (error) {
    console.error("Create Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const getSubscription= async (req, res) => {
  try {
    
    // Check if a subscription with same planName and type exists
    const existingSubscription = await subscriptionModel.findById({_id:req.params.id});
      return res.status(200).json({
        success: true,
        message: "Subscription list got successfully",
        data: existingSubscription,
      });
  } catch (error) {
    console.error("Create Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const userList = async (req, res) => {
  try {
    
    // Check if a subscription with same planName and type exists
    const users = await userModel.find({type:'user'}).sort({createdAt:-1});
      return res.status(200).json({
        success: true,
        message: "Users list got successfully",
        data: users,
      });
  } catch (error) {
    console.error("Create Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


const userDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required",
      });
    }

    const user = await userModel.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User details retrieved successfully",
      data: user,
    });
  } catch (error) {
    console.error("User Details Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};


const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for missing fields
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    // Find admin by email
    const admin = await userModel.findOne({email,type:"admin",password});

    if (!admin) {
      return res.status(404).json({ success: false, message: "Invalid credentials" });
    }
      // Compare password
    // const isMatch = await bcrypt.compare(password, admin.password);
    // if (!isMatch) {
    //   return res.status(401).json({ success: false, message: "Invalid credentials" });
    // }

     // Token expiry in seconds (2 hours)
    const expiresInSeconds = 2 * 60 * 60;
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds; 

    //generate token
    const token= jwt.sign({
        adminId: admin._id,
        email: admin.email,
        type:'admin'
      },process.env.securect_key,{expiresIn:'2hr'});
    return res.status(200).json({
      success: true,
      message: "Login successfully!",
      token,
      expiresAt,
      data: admin
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    return res.status(500).json({ success: false, message: error.message});
  }
};


const createAdmin = async (req,res) => {
  try{
     const { email, password,type } = req.body;

    // Check for missing fields
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    // Find admin by email
    const admin = await userModel.findOne({email,type:"admin"});
    if (admin) {
      return res.status(404).json({ success: false, message: "Admin all ready exist" });
    }
     //const hashedPassword = await bcrypt.hash("password", 10);

  const insertAdmin = new userModel({
    email,
    password,//: hashedPassword,
    type,
  });

  await insertAdmin.save();
    res.status(200).json({
      success: true,
      message: "Admin created  successfully",
     
    });
 

  }catch(err){
    return res.status(500).json({success:false,message:err.message});
  }
};
 

const activeAndDeactiveUser = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: "userId is required" });
    }

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if(user.actStatus === true){
     await userModel.findByIdAndUpdate({_id:userId}, { actStatus:false}, { new: true });

    res.status(200).json({
      success: true,
      message: `User status changed to Active  successfully`,
    });
    }else{
      await userModel.findByIdAndUpdate({_id:userId}, { actStatus:true}, { new: true });
 
    res.status(200).json({
      success: true,
      message: `User status changed to Inactive successfully`,
    });
    }
    

  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Create or update about content
const about = async (req, res) => {
  try {
    const { title, content } = req.body;
    let about = await aboutModel.findOne();
    if (about) {
     await aboutModel.findOneAndUpdate({},{title, content},{new:true});
     return  res.json({ success: true, data: about,message:'Data updated successfully' });
    } else {
      about = new aboutModel({ title, content });
    }
    await about.save();
    res.json({ success: true, data: about,message:'Data added successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Get about content
const getAbout = async (req, res) => {
  try {
    const about = await aboutModel.findOne();
    res.json({ success: true, data: about });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
 


const addFAQ = async (req, res) => {
  try {
    const { question, answer } = req.body;
    const faq = new faqModel({ question, answer });
    await faq.save();
    res.json({ success: true, data: faq });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getFAQs = async (req, res) => {
  try {
    const faqs = await faqModel.find().sort({ createdAt: -1 });
    res.json({ success: true, data: faqs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
const deleteFAQ = async (req, res) => {
  try {
    await faqModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "FAQ deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateFAQ = async (req, res) => {
  try {
    const {question,answer}=req.body;
    await faqModel.findByIdAndUpdate(req.params.id,{question,answer},{new:true});
    res.json({ success: true, message: "FAQ Updated" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const submitContact = async (req, res) => {
  try {
    const { name, email, phone,whatsAppNumber } = req.body;
    const  exists=await contactModel.findOne({});
    if(exists){
      await contactModel.findOneAndUpdate({},{name:name,email:email,phone:phone,whatsAppNumber},{new:true});
    }
    const contact = new contactModel({ name, email, phone,whatsAppNumber  });
    await contact.save();
    res.json({ success: true, message: "Message submitted", data: contact });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getContacts = async (req, res) => {
  try {
    const contacts = await contactModel.findOne();
    res.json({ success: true, data: contacts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// Add or Update Terms
const createOrUpdateTerms = async (req, res) => {
  try {
    const { title, content } = req.body;

    let terms = await termsAndCondictionModel.findOne();
    if (terms) {
      
      await termsAndCondictionModel.findOneAndUpdate({},{title:title,content:content},{new:true});
       return res.status(200).json({ success: true, message: "Updated successfully", data: terms });
    } else {
      terms = await termsAndCondictionModel.create({ title, content });
    }
    return res.status(200).json({ success: true, message: "Added successfully", data: terms });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get Terms
const getTerms = async (req, res) => {
  try {
    const terms = await termsAndCondictionModel.findOne();
    if (!terms) {
      return res.status(404).json({ success: false, message: "No terms found" });
    }
    return res.status(200).json({ success: true, data: terms });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


// Create a new quick note
const addQuickNote =async (req, res) => {
  try {
    const newNote = new quickNoteModel({
      image:req.file.filename,
      title:req.body.title,
      text:req.body.text
    });
    await newNote.save();
    res.status(200).json({ success: true, message: 'Quick note added', data: newNote });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error adding note', error: error.message });
  }
};

// Get all quick notes
const getQuickNote =async (req, res) => {
  try {
    const notes = await quickNoteModel.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: notes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching notes', error: error.message });
  }
};

// Get a single note by ID
const getQuickNoteById = async (req, res) => {
  try {
    const note = await quickNoteModel.findById(req.params.id);
    if (!note) return res.status(404).json({ success: false, message: 'Note not found' });
    res.status(200).json({ success: true, data: note });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching note', error: error.message });
  }
};

// Update a note by ID
const updateQuickNoteById= async (req, res) => {
  try {
    const obj={
      title:req.body.title,
      text:req.body.text
    }
    if(req.file){
      obj.image=req.file.filename
    }
    const updatedNote = await quickNoteModel.findByIdAndUpdate(req.params.id, obj, { new: true });
    res.status(200).json({ success: true, message: 'Note updated', data: updatedNote });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating note', error: error.message });
  }
};

// Delete a note by ID
const deleteQuickNoteById= async (req, res) => {
  try {
    await quickNoteModel.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Note deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting note', error: error.message });
  }
};


//membership plan list
const getMembershipPlanList = async (req, res) => {
  try {
   
    const subscription = await buySubscriptionModel.aggregate([
      {
        $sort:{createdAt:1}
      },
      {
        $lookup:{
          from:"subscriptions",
          localField:"planId",
          foreignField:"_id",
          as:"subscriptions_details"
        }
      },{
        $unwind:"$subscriptions_details"
      },
      {
        $lookup:{
          from:"users",
          localField:"userId",
          foreignField:"_id",
          as:"users"
        }
      },{
        $unwind:"$users"
      },
      {
        $project:{
          _id:1,
          userId:1,
          planId:1,
          startDate:1,
          endDate:1,
          status:1,
          paymentMethod:1,
           transactionId:1,
          createdAt:1,
          usersName:"$users.fullName",
          profile:"$users.profile",
          phone:"$users.phone",
          email:"$users.email",
          planName:"$subscriptions_details.planName",
          type:"$subscriptions_details.type",
           monthly:"$subscriptions_details.monthly",
          yearly:"$subscriptions_details.yearly",

        }
      }
           

    ]);

    return res.status(200).json({
      success: true,
      message: "Subscription purchased successfully",
      data: subscription
    });

  } catch (error) {
    console.error("Buy Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message:error.message
    });
  }
        };


const getMembershipDetails = async (req, res) => {
  try {
   
    const subscription = await buySubscriptionModel.aggregate([
    {
      $match:{
        _id:new mongoose.Types.ObjectId(req.params.id)
      }

    },
      
      {
        $lookup:{
          from:"subscriptions",
          localField:"planId",
          foreignField:"_id",
          as:"subscriptions_details"
        }
      },{
        $unwind:"$subscriptions_details"
      },
      {
        $lookup:{
          from:"users",
          localField:"userId",
          foreignField:"_id",
          as:"users"
        }
      },{
        $unwind:"$users"
      },
      {
        $project:{
          _id:1,
          userId:1,
          planId:1,
          startDate:1,
          endDate:1,
          status:1,
          paymentMethod:1,
           transactionId:1,
          createdAt:1,
          usersName:"$users.fullName",
          profile:"$users.profile",
          phone:"$users.phone",
          email:"$users.email",
          planName:"$subscriptions_details.planName",
          type:"$subscriptions_details.type",
           monthly:"$subscriptions_details.monthly",
          yearly:"$subscriptions_details.yearly",

        }
      }
           

    ]);

    return res.status(200).json({
      success: true,
      message: "Subscription purchased successfully",
      data: subscription
    });

  } catch (error) {
    console.error("Buy Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message:error.message
    });
  }
        };

const buySubscriptionListByUserId = async (req, res) => {
          try {
            const { userId } = req.body;
            if (!userId) {
              return res.status(400).json({
                success: false,
                message: "userId"
              });
            }
        
            const subscription = await buySubscriptionModel.aggregate([
              {
                $match:{
                  userId:new mongoose.Types.ObjectId(userId)
                }
              },
              {
                $sort:{createdAt:1}
              },
              {
                $lookup:{
                  from:"subscriptions",
                  localField:"planId",
                  foreignField:"_id",
                  as:"subscriptions_details"
                }
              },{
                $unwind:"$subscriptions_details"
              },

               {
        $lookup:{
          from:"users",
          localField:"userId",
          foreignField:"_id",
          as:"users"
        }
      },{
        $unwind:"$users"
      },

              {
                $project:{
                  _id:1,
                  userId:1,
                  planId:1,
                  startDate:1,
                  endDate:1,
                  status:1,
                  paymentMethod:1,
                   transactionId:1,
                  createdAt:1,
                    usersName:"$users.fullName",
          profile:"$users.profile",
          phone:"$users.phone",
          email:"$users.email",
                  planName:"$subscriptions_details.planName",
                  type:"$subscriptions_details.type",
                   monthly:"$subscriptions_details.monthly",
                  yearly:"$subscriptions_details.yearly",
        
                }
              }
                   
        
            ]);
        
            return res.status(201).json({
              success: true,
              message: "Subscription purchased successfully",
              data: subscription
            });
        
          } catch (error) {
            console.error("Buy Subscription Error:", error);
            return res.status(500).json({
              success: false,
              message:error.message
            });
          }
  };


const getAllTransactions = async (req, res) => {
  try {
    const transactions = await transactionModel.find({}).sort({ createdAt: -1 });
    res.json({ success: true, data: transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


const dashboardData=async(req,res)=>{
  try{
    const transactions=await transactionModel.find({}).sort({createdAt:-1});
    const users=await userModel.find({}).sort({createdAt:-1});
    const subscriptions=await subscriptionModel.find({}).sort({createdAt:-1});
    const totalTransactions=transactions.reduce((sum,item)=>sum+item.amount,0);
    const totalUsers=users.length;
    const totalSubscriptions=subscriptions.length;
    res.json({success:true,
      data:{
        totalTransactions,
        totalUsers,
        totalSubscriptions
      }
    });
    }catch(error){
      res.status(500).json({success:false,error:error.message});
      }
      };

      
const getRevenueStats = async (req, res) => {
  try {
    const filter = req.query.filter || "daily"; 

    let matchStage = { status: "pending" }; 
    let groupStage = {};
    let categories = [];

    if (filter === "daily") {
      // Last 1 day (hourly data)
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 1);
      matchStage.transactionDate = { $gte: startDate };

      groupStage = {
        _id: { $hour: "$transactionDate" },
        totalRevenue: { $sum: "$amount" }
      };
      categories = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    }

    else if (filter === "weekly") {
      // Last 7 days (day names)
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7);
      matchStage.transactionDate = { $gte: startDate };

      groupStage = {
        _id: { $dayOfWeek: "$transactionDate" },
        totalRevenue: { $sum: "$amount" }
      };
      categories = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    }

    else if (filter === "monthly") {
      // Last 30 days
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      matchStage.transactionDate = { $gte: startDate };

      groupStage = {
        _id: { $dayOfMonth: "$transactionDate" },
        totalRevenue: { $sum: "$amount" }
      };
      categories = Array.from({ length: 30 }, (_, i) => `${i + 1}`);
    }

    else if (filter === "yearly") {
      // Last 12 months
      const startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
      matchStage.transactionDate = { $gte: startDate };

      groupStage = {
        _id: { $month: "$transactionDate" },
        totalRevenue: { $sum: "$amount" }
      };
      categories = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
                    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    }

    // Run aggregation
    const revenueData = await transactionModel.aggregate([
      { $match: matchStage },
      { $group: groupStage },
      { $sort: { _id: 1 } }
    ]);

    // Map results into full category array (fill missing with 0)
    const revenueMap = Object.fromEntries(categories.map(c => [c, 0]));

    revenueData.forEach(item => {
      let key;
      if (filter === "weekly") key = categories[item._id - 1];
      else if (filter === "yearly") key = categories[item._id - 1];
      else key = `${item._id}`;
      revenueMap[key] = item.totalRevenue;
    });

    const series = Object.values(revenueMap);

    res.json({
      success: true,
      categories,
      series: [{ name: "Revenue", data: series }]
    });

  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


const getMembershipStats=async(req,res)=>{
  try{
    
    let totalUsers = await userModel.countDocuments({ type: "user" });
    let uniqueActiveUsers = await buySubscriptionModel.aggregate([
  { $match: { status: "active" } }, 
  { $group: { _id: "$userId" } },   
  { $count: "total" }              
]);

uniqueActiveUsers = uniqueActiveUsers[0]?.total || 0;
let test =Number(totalUsers - uniqueActiveUsers);
let membershipPercentage = Number(uniqueActiveUsers *100 /totalUsers );
let  nonMembershipPercentage=Number((test) *100 /totalUsers);


    
    res.json({success:true,
      data:{
        membershipPercentage,
        nonMembershipPercentage,
        totalUsers,
        noMembershipUser:test,
      }
    });
    }catch(error){
      res.status(500).json({success:false,error:error.message});
      }
      };



const getUserReligionStats = async (req, res) => {
  try {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 7); // Last 7 days

    let weeklyRevenueByDay = await transactionModel.aggregate([
      {
        $match: {
          transactionDate: { $gte: startOfWeek },
          status: "pending" // or success based on your logic
        }
      },
      {
        $group: {
          _id: { $dayOfWeek: "$transactionDate" },
          totalRevenue: { $sum: "$amount" }
        }
      },
      {
        $project: {
          dayOfWeek: {
            $switch: {
              branches: [
                { case: { $eq: ["$_id", 1] }, then: "Sun" },
                { case: { $eq: ["$_id", 2] }, then: "Mon" },
                { case: { $eq: ["$_id", 3] }, then: "Tue" },
                { case: { $eq: ["$_id", 4] }, then: "Wed" },
                { case: { $eq: ["$_id", 5] }, then: "Thu" },
                { case: { $eq: ["$_id", 6] }, then: "Fri" },
                { case: { $eq: ["$_id", 7] }, then: "Sat" }
              ],
              default: "Unknown"
            }
          },
          totalRevenue: 1
        }
      }
    ]);

    // Fill missing days with 0
    const allDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const revenueMap = Object.fromEntries(allDays.map(day => [day, 0]));

    weeklyRevenueByDay.forEach(item => {
      revenueMap[item.dayOfWeek] = item.totalRevenue;
    });

    // Calculate total revenue for percentage
    const totalRevenue = Object.values(revenueMap).reduce((sum, val) => sum + val, 0);

    // Prepare result with percentage
    const result = allDays.map(day => {
      const revenue = revenueMap[day];
      const percentage = totalRevenue > 0 ? ((revenue / totalRevenue) * 100).toFixed(2) : "0.00";
      return {
        dayOfWeek: day,
        totalRevenue: revenue,
        percentage: `${percentage}%`
      };
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
};


const saveImageList = async (req, res) => {
  const {userId} = req.query;

  if (!userId) {
    return res.status(400).json({ message: "userId,is required" });
  }

  try {
    const images = await saveImageModel.find({userId,type:"2d" }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Saved images fetched successfully",
      total: images.length,
      data: images,
    });
  } catch (error) {
    console.error("Get Saved Images Error:", error);
    return res.status(500).json({ message:error.message });
  }
};



//membership plan list
const getMembershipPlanListByUser = async (req, res) => {
  try {
     const {userId} = req.query;

  if (!userId) {
    return res.status(400).json({ message: "userId is required" });
  }
   
    const subscription = await buySubscriptionModel.aggregate([
      {
        $match:{
          userId:new mongoose.Types.ObjectId(userId)
        }
      },
      {
        $sort:{createdAt:1}
      },
      {
        $lookup:{
          from:"subscriptions",
          localField:"planId",
          foreignField:"_id",
          as:"subscriptions_details"
        }
      },{
        $unwind:"$subscriptions_details"
      },
      {
        $lookup:{
          from:"users",
          localField:"userId",
          foreignField:"_id",
          as:"users"
        }
      },{
        $unwind:"$users"
      },
      {
        $project:{
          _id:1,
          userId:1,
          planId:1,
          startDate:1,
          endDate:1,
          status:1,
          paymentMethod:1,
           transactionId:1,
          createdAt:1,
          usersName:"$users.fullName",
          profile:"$users.profile",
          phone:"$users.phone",
          email:"$users.email",
          planName:"$subscriptions_details.planName",
          type:"$subscriptions_details.type",
           monthly:"$subscriptions_details.monthly",
          yearly:"$subscriptions_details.yearly",

        }
      }
           

    ]);

    return res.status(200).json({
      success: true,
      message: "Subscription purchased successfully",
      data: subscription
    });

  } catch (error) {
    console.error("Buy Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message:error.message
    });
  }
        };



//module.exports
module.exports={
  createSubscription,
  subscriptionList,
  userList,
  userDetails,
  adminLogin,
  createAdmin,
  activeAndDeactiveUser,
  getSubscription,
  about,
  getAbout,
  addFAQ,
  getFAQs,
  deleteFAQ,
  submitContact,
  getContacts,
  createOrUpdateTerms,
  getTerms,
  updateFAQ,
  addQuickNote,
 getQuickNoteById,
 updateQuickNoteById,
  deleteQuickNoteById,
 getQuickNote,
 getMembershipPlanList,
 buySubscriptionListByUserId,
 getAllTransactions,
 getMembershipDetails,
 dashboardData,
 getRevenueStats,
 getMembershipStats,
 getUserReligionStats,
 saveImageList,
 getMembershipPlanListByUser,


};