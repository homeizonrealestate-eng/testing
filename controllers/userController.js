const { 
  userModel,
  imageModel,
  buySubscriptionModel,
  saveImageModel,
} = require('./../models/userModel');

const { 
 subscriptionModel,
 faqModel,
 aboutModel,
 contactModel,
 quickNoteModel,
 termsAndCondictionModel,
} = require('./../models/adminModel');



const jwt = require('jsonwebtoken');
require('dotenv').config();
const securect_key = process.env.securect_key;
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
  const OpenAI = require('openai');



//make reuseable function
function generateOtp(length = 4, characters = "0123456789") {
  return Array.from({ length }, () => characters[Math.floor(Math.random() * characters.length)]).join('');
}

function generatePassword(length = 8, characters = '0123456789@#$&*!abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  return Array.from({ length }, () => characters[Math.floor(Math.random() * characters.length)]).join('');
}

const { admin, messaging } = require(".././firebase");


//generate image
const Replicate = require("replicate");
const axios = require("axios"); 
const sharp = require("sharp");
const streamifier = require("streamifier");
const cloudinary = require("cloudinary").v2;
require("dotenv").config();
const { writeFile } = require("fs/promises");
  const fs = require("fs");

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});




const generate2D_images = async (req, res) => {
  const { userId, style, color, spaceType, prompt } = req.body;
  if (!userId || !style || !color || !spaceType || !prompt) {
    return res
      .status(400)
      .json({ success: false, message: 'userId, style, prompt, color, spaceType, and roomUrl are required' });
  }

  try {
    const roomFile = req.files?.roomUrl?.[0]?.path;
    if (!roomFile) {
      return res.status(400).json({ success: false, message: 'Room image is required' });
    }

    const roomImageBuffer = fs.readFileSync(roomFile);

    // Convert to RGB PNG format
    const rgbBuffer = await sharp(roomImageBuffer)
      .flatten({ background: { r: 255, g: 255, b: 255 } }) // remove alpha
      .png()
      .toBuffer();

    const modelVersion =
      'youzu/stable-interiors-v2:4836eb257a4fb8b87bac9eacbef9292ee8e1a497398ab96207067403a4be2daf';

    // Build an array of promises instead of awaiting one by one
    const promises = Array.from({ length: 2 }, (_, i) =>
      replicate.run(modelVersion, {
        input: {
          image: rgbBuffer,
          prompt: `
            Design a ${spaceType} in a photorealistic ${style}.
            Apply the following color scheme: ${color}.
            Details: ${prompt}
          `,
          negative_prompt: `
            lowres, watermark, banner, logo, contactinfo, text, deformed, blurry, blur, out of focus, out of frame,
            surreal, extra limbs, extra furniture, ugly, overlapping objects, distorted furniture, impossible layout,
            broken geometry, unrealistic proportions, floating furniture, furniture merging with walls or windows, 
            warped walls, curved walls, mirrors, mirrored surfaces, plush walls, fabric walls, soft focus, poor lighting,
            artifacts, cut-off furniture
          `,
          prompt_strength: 0.8,
          guidance_scale: 15,
          num_inference_steps: 50,
          seed: Date.now() + i,
        },
        wait: true,
      })
    );

    // Run all in parallel
    const results = await Promise.all(promises);

    // Extract URLs
    const imageUrls = results.map((output) => output.url());

    await imageModel.create({ userId, images: imageUrls });

    return res.json({ success: true, images: imageUrls });
  } catch (err) {
    console.error('Error generating image:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
};

const { spawn } = require("child_process");
const path = require("path");

const pythonScript = path.resolve(__dirname, "../python/3dmodel.py");

const generate3D_images = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: "error", message: "Image file is required" });
    }

    const imagePath = path.resolve(req.file.path);
    console.log("Image received at:", imagePath);

    const py = spawn("python", [pythonScript, imagePath]);

    let dataString = "";
    let errorString = "";

    py.stdout.on("data", (data) => {
      dataString += data.toString();
    });

    py.stderr.on("data", (data) => {
      errorString += data.toString();
      console.error("Python Error:", errorString);
    });

    py.on("close",async (code) => {
      if (code !== 0) {
        return res.status(500).json({
          status: "error",
          message: "Python script failed",
          error: errorString,
        });
      }

        try {
        // Python script should output GLB file path
        const glbFilePath = dataString.trim(); // make sure Python prints only the path

        if (!fs.existsSync(glbFilePath)) {
          return res.status(500).json({
            status: "error",
            message: "GLB file not found at output path",
          });
        }
        

        // Upload GLB file to Cloudinary
        const uploadResult = await cloudinary.uploader.upload(glbFilePath, {
          resource_type: "raw", // GLB is not image/video
          folder: "glb_models",
          use_filename: true,
          unique_filename: false,
        });

        // Send result
        res.json({
          status: "success",
          glb: uploadResult.secure_url,
        });

        // Cleanup local file
        fs.unlinkSync(glbFilePath);
      } catch (err) {
        console.error("Error:", err);
        res
          .status(500)
          .json({ status: "error", message: "Failed to parse/upload GLB" });
      }
    });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ status: "error", message: "Internal server error" });
  }
};



const userLogin=async(req,res)=>{
  try {
    const {phoneNumber,fcmId } = req.body;
    if(!phoneNumber){
      return res.status(400).json({success:false,message:"Please enter your phoneNumber and fcmId is optional."});
    }
    const user = await userModel.findOne({phone:phoneNumber});
    const otp=generateOtp();
    if (user) {
      await userModel.findOneAndUpdate({phone:phoneNumber},{otp},{new:true});
      return res.status(200).json({ success:true,
         message: "Opt generated successfully",
         data:{
          otp:otp,
          fcmId:fcmId,
          phone:phoneNumber
         }
       });
      }
       //insert new user
       const newuser=new userModel({ phone:phoneNumber,otp:otp,fcmId:fcmId});
       const data=newuser.save();
       return res.status(200).json({ success:true,
        message: "User created successfully",
        data:{
          otp:otp,
          fcmId:fcmId,
          phone:phoneNumber
          }
          }
          );

        }catch(error){
          return res.status(500).json({success:false,message:error.message
            });
        }
}

const getGeneratedImageList=async(req,res)=>{
  try{
    const {userId}=req.body;
     if(!userId){
      return res.status(400).json({success:false,message:"Please enter your userId  is optional."});
    }
    const imageList=await imageModel.find({userId:userId}).sort({createdAt:-1});
    if(!imageList || imageList.length===0){
      return res.status(400).json({success:false,message:"No image found."});
    }
    res.status(200).json({success:true,message:"Image list fetched successfully",data:imageList
    });
      }catch(error){
        return res.status(500).json({success:false,message:error.message});
         
}
};


const getUserById=async(req,res)=>{
  try{
    const {userId}=req.body;
     if(!userId){
      return res.status(400).json({success:false,message:"Please enter your userId  is optional."});
    }
    const user=await userModel.findById({_id:userId});
    if(!user || user.length===0){
      return res.status(400).json({success:false,message:"No image found."});
    }
    res.status(200).json({success:true,message:"user fetched successfully",data:user
    });
      }catch(error){
        return res.status(500).json({success:false,message:error.message});
         
}
};


const updateUserById=async(req,res)=>{
  try{
    const {userId,
          fullName,
          email,
          password,
          country,
          state,
          city,
    }=req.body;
     if(!userId){
      return res.status(400).json({success:false,message:"Please enter your userId  is optional.are fullName,email,password, country, state,city,profile"});
    }
     
    const obj={
      fullName,
      email,
      password,
      country,
      state,
      city,
    }
    if(req.file){
      obj.profile=req.file.profile;
    }
    const user=await userModel.findByIdAndUpdate({_id:userId},{
      $set:req.body
    },{new:true});
    
    res.status(200).json({success:true,message:"User data updated successfully"
    });
      }catch(error){
        return res.status(500).json({success:false,message:error.message});
         
}
};



const verifyOtp = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: "phone and otp are required" });
    }

    const user = await userModel.findOne({phone });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.otp != otp) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }
   // Update status based on fullName existence
   const status = user.fullName != null ? true : false;
    res.status(200).json({ success: true, message: "OTP verified successfully",status,data:user });

  } catch (error) {
    console.error("OTP verification error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


const getSubscriptionList = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: "userId is required" });
    }

    const userPlans = await buySubscriptionModel.find({ userId, status: 'active' });
    const existingPlans = await subscriptionModel.find({});

    const updatedSubscriptions = existingPlans.map((plan) => {
      const matched = userPlans.find(
        (userPlan) => userPlan.planId.toString() === plan._id.toString()
      );

      // Clone monthly and yearly arrays with status flags
      const updatedMonthly = plan.monthly.map((month) => {
        let twod_status = false;
        let threed_status = false;
        let threed_ar_status = false;

        if (matched && matched.type?.toLowerCase() === 'monthly') {
          const planType = matched.planType?.toLowerCase();
          if (planType === '2d') twod_status = true;
          if (planType === '3d') threed_status = true;
          if (planType === '3d+ar') threed_ar_status = true;
        }

        return {
          ...month._doc,
          twod_status,
          threed_status,
          threed_ar_status,
        };
      });

      const updatedYearly = plan.yearly.map((year) => {
        let twod_status = false;
        let threed_status = false;
        let threed_ar_status = false;

        if (matched && matched.type?.toLowerCase() === 'yearly') {
          const planType = matched.planType?.toLowerCase();
          if (planType === '2d') twod_status = true;
          if (planType === '3d') threed_status = true;
          if (planType === '3d+ar') threed_ar_status = true;
        }

        return {
          ...year._doc,
          twod_status,
          threed_status,
          threed_ar_status,
        };
      });

      return {
        _id: plan._id,
        planName: plan.planName,
        type: plan.type,
        status: plan.status,
        monthly: updatedMonthly,
        yearly: updatedYearly,
        __v: plan.__v,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Subscription lists got successfully",
      data: updatedSubscriptions,
    });

  } catch (error) {
    console.error("Get Subscription List Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const buySubscription = async (req, res) => {
  try {
    const { userId,type, planId, startDate, planType, paymentMethod, transactionId } = req.body;
    if (!userId || !startDate) {
      return res.status(400).json({
        success: false,
        message: "userId, planId, startDate, type,planType, paymentMethod, transactionIdare required"
      });
    }

    const subscription = await buySubscriptionModel.create({
      userId,
      planId,
      startDate,
      planType,
      type,
      paymentMethod,
      transactionId,
      status: 'active'
    });

    return res.status(201).json({
      success: true,
      message: "Subscription purchased successfully",
      data: subscription
    });

  } catch (error) {
    console.error("Buy Subscription Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message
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

const getStatesByCountry = async (req, res) => {
  try {
    const { country } = req.body;

    if (!country) {
      return res.status(400).json({ success: false, message: 'country is required' });
    }

    const response = await axios.post('https://countriesnow.space/api/v0.1/countries/states', {
      country
    });

    if (!response.data.data.states) {
      return res.status(404).json({ success: false, message: 'No states found' });
    }

    res.status(200).json({ success: true, data: response.data.data.states });
  } catch (error) {
    console.error("Fetch states error:", error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch states' });
  }
};


const getAllCountries = async (req, res) => {
  try {
    const response = await axios.get('https://countriesnow.space/api/v0.1/countries/positions');
    
    const countries = response.data.data.map(c => ({
      name: c.name,
      iso2: c.iso2
    }));

    res.status(200).json({ success: true, data: countries });
  } catch (error) {
    console.error("Fetch countries error:", error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch countries' });
  }
};

const getAbout = async (req, res) => {
  try {
    const about = await aboutModel.findOne();
    res.status(200).json({ success: true,message:"Data got successfullY",data: about });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
 

const getFAQs = async (req, res) => {
  try {
    const faqs = await faqModel.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, message:"Data got successfullY",data: faqs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const getTerms = async (req, res) => {
  try {
    const terms = await termsAndCondictionModel.findOne();
    if (!terms) {
      return res.status(404).json({ success: false, message: "No terms found" });
    }
    return res.status(200).json({ success: true,message:"Data got successfullY", data: terms });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};


const getContacts = async (req, res) => {
  try {
    const contacts = await contactModel.findOne();
    res.status(200).json({ success: true,message:"Data got successfullY", data: contacts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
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

  
const deleteImage = async (req, res) => {
  const { imageUrl,imageId } = req.body;

  if (!imageUrl || !imageId) {
    return res.status(400).json({ message: "imageUrl and imageId are required" });
  }

  try {
    const document = await imageModel.findById(imageId);

    if (!document) {
      return res.status(404).json({ message: "Document not found" });
    }

    // Filter out the image to be deleted
    const updatedImages = document.images.filter(img => img !== imageUrl);

    if (updatedImages.length === 0) {
      // If no images left, delete the document
      await imageModel.findByIdAndDelete(imageId);
      return res.status(200).json({ message: "Image deleted and document removed as images array is empty." });
    } else {
      // Update the images array
      document.images = updatedImages;
      await document.save();
      return res.status(200).json({ message: "Image deleted from array.", updatedImages });
    }
  } catch (error) {
    console.error("Delete Image Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const saveImage = async (req, res) => {
  const { imageUrl, userId } = req.body;

  if (!imageUrl || !userId) {
    return res.status(400).json({ message: "imageUrl and userId are required" });
  }

  try {
    // Check if image is already saved
    const existing = await saveImageModel.findOne({ imageUrl, userId });

    if (!existing) {
      // Save image
      await saveImageModel.create({ imageUrl, userId });
      return res.status(200).json({ message: "Image added to save list" });
    }

    // If already exists, remove it
    await saveImageModel.findByIdAndDelete(existing._id);
    return res.status(200).json({ message: "Image removed from save list" });

  } catch (error) {
    console.error("Save/Remove Image Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

const saveImageList = async (req, res) => {
  const { userId,type } = req.body;

  if (!userId) {
    return res.status(400).json({ message: "userId,type is required" });
  }

  try {
    const images = await saveImageModel.find({userId,type }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Saved images fetched successfully",
      total: images.length,
      data: images,
    });
  } catch (error) {
    console.error("Get Saved Images Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};


   
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});


// Temporary in-memory chat history store
let chatHistory = [];

// API to send message to AI and store conversation
const chat = async (req, res) => {
    const { input, userId } = req.body;
    if (!input) {
        return res.status(400).json({ error: 'input and userId are required' });
    }

    try {
        const response = await openai.responses.create({
            model: "gpt-5",
            input
        });

        const data = {
            id: response.id,
            model: response.model,
            user_input: input,
            output_text: response.output_text,
            created_at: response.created_at,
            userId: userId || "guest"
        };

        // Save to history
        chatHistory.push(data);

        res.json({ reply: data });

    } catch (err) {
        console.error('OpenAI API Error:', err);
        res.status(500).json({ error: err.message });
    }
};

// API to get all AI responses for a user
const ai_responses = async (req, res) => {
    try {
        const { userId } = req.query;
        if(!userId){
          return res.status(400).json({ error: 'userId is required' });
        }

        // Filter by user if provided
        const results = userId
            ? chatHistory.filter(chat => chat.userId === userId)
            : chatHistory;

        res.json({
            success: true,
            count: results.length,
            data: results
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: error.message });
    }
};



const MESHY_API = "https://api.meshy.ai/openapi/v2";
const api = axios.create({
  baseURL: MESHY_API,
  headers: {
    Authorization: `Bearer ${process.env.MESHY_API_KEY}`,
    "Content-Type": "application/json",
  },
});

// Helper function: poll task status
async function waitForTask(taskId) {
  while (true) {
    const { data } = await api.get(`/text-to-3d/${taskId}`);
    if (data.status === "SUCCEEDED") {
      return data;
    }
    if (data.status === "FAILED") {
      throw new Error("Task failed: " + JSON.stringify(data));
    }
    await new Promise(r => setTimeout(r, 5000)); // wait 5 sec
  }
}


// Allowed art styles for the API (example list - check docs for full list)
const allowedArtStyles = [
  "realistic",
  "modern",
  "cartoon",
  "anime",
  "lowpoly",
  "cyberpunk",
  "isometric"
];

// Utility: sanitize style input
function getValidArtStyle(style) {
  return allowedArtStyles.includes(style.toLowerCase()) ? style.toLowerCase() : "realistic";
}

const generate_3d_image = async (req, res) => {
  try {
    const { userId, style, color, spaceType } = req.body;

    if (!userId || !style || !color || !spaceType) {
      return res.status(400).json({
        success: false,
        message: "userId, style, color, and spaceType are required fields",
      });
    }

    const artStyle = getValidArtStyle(style);

    // ✅ Shorter Prompt (fits API limit)
    const prompt = `
      Ultra-photorealistic ${spaceType} in ${artStyle} style with a ${color} palette.
      Furnish with realistic ${getFurnitureTypes(spaceType)}.
      Add wall décor (art, shelves, TV), rugs, curtains, plants, lighting.
      Keep architecture unchanged (doors, windows, walls).
      Ensure cozy, functional look with 95% floor coverage.
    `;

    const negativePrompt = `
      lowres, blurry, deformed, distorted, poor lighting, watermark, logo, text, surreal,
      broken geometry, impossible layout, floating furniture, unrealistic proportions
    `;

    // 1. Start Preview Task
    const { data: preview } = await api.post("/text-to-3d", {
      mode: "preview",
      prompt,
      negative_prompt: negativePrompt,
      art_style: artStyle, // ✅ safe value
      quality: "high",     // use "high" instead of "ultra" if not supported
      resolution: "2k",    // reduce to 2k to avoid payload rejection
    });

    const previewTaskId = preview.result;

    // ✅ Step 2: Wait for Preview to finish
    const previewResult = await waitForTask(previewTaskId);
    console.log("✅ Preview Finished:", previewResult.status);

    // ✅ Step 3: Refine task for PBR & realism
    const { data: refine } = await api.post("/text-to-3d", {
      mode: "refine",
      preview_task_id: previewTaskId,
      enable_pbr: true,        // 🔥 physically based rendering textures
      enhance_detail: true,    // 🔥 more geometry details
      lighting_quality: "hdr", // 🔥 better lighting maps
    });

    const refineTaskId = refine.result;

    // ✅ Step 4: Wait for Refine to finish
    const refineResult = await waitForTask(refineTaskId);
    console.log("✅ Refine Finished:", refineResult.status);

    // ✅ Step 5: Send response
    return res.json({
      success: true,
      message: "3D model generated successfully",
      previewTaskId,
      status: refineResult.status,
      preview: refineResult.preview_image,
      model: {
        glb: refineResult.model_urls?.glb,
        usdz: refineResult.model_urls?.usdz,
       
      },
    });
  } catch (err) {
    console.error("❌ Error generating 3D:", err.response?.data || err.message);
    res.status(500).json({ success: false, error: err.response?.data || err.message });
  }
};




const FormData =require ("form-data");


// Poll until task finishes
async function waitForTask(taskId) {
  while (true) {
    const { data } = await axios.get(
      `https://api.meshy.ai/openapi/v1/image-to-3d/${taskId}`, // ✅ correct endpoint
      {
        headers: {
          Authorization: `Bearer ${process.env.MESHY_API_KEY}`,
        },
      }
    );

    if (data.status === "SUCCEEDED") return data;
    if (data.status === "FAILED") {
      throw new Error("Task failed: " + JSON.stringify(data));
    }

    // wait 5s before retry
    await new Promise((r) => setTimeout(r, 5000));
  }
}

 const generate_3dimage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image is required" });
    }

    // Build multipart form
    const formData = new FormData();
    formData.append("mode", "preview");
    formData.append(
      "prompt",
      req.body.prompt || "Luxury modern living room with sofa, table and TV"
    );
    formData.append("image", fs.createReadStream(req.file.path));

    // Send to Meshy
    const { data: task } = await axios.post(
      "https://api.meshy.ai/openapi/v1/image-to-3d", // ✅ correct endpoint
      formData,
      {
        headers: {
          Authorization: `Bearer ${process.env.MESHY_API_KEY}`,
          ...formData.getHeaders(),
        },
      }
    );

    console.log("Task created:", task);

    // Poll until finished
    const result = await waitForTask(task.result);

    res.json({
      message: "3D model generated successfully",
      result,
    });
  } catch (err) {
    console.error("Error generating 3D:", err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
};





const generate3D_single_images = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "roomUrl file is required" });
    }

    // Convert uploaded file to Base64 Data URI
    const fileData = fs.readFileSync(req.file.path);
    const base64Image = `data:${req.file.mimetype};base64,${fileData.toString("base64")}`;
    console.log("✅ Base64 image generated");

    // Step 1: Submit task to Meshy
    const headers = { Authorization: `Bearer ${process.env.MESHY_API_KEY}` };
    const payload = {
      image_url: base64Image,
      enable_pbr: true,
      should_remesh: true,
      should_texture: true,
    };

    const meshyUploadRes = await axios.post(
      "https://api.meshy.ai/openapi/v1/image-to-3d",
      payload,
      { headers }
    );

    console.log("📨 Meshy initial response:", meshyUploadRes.data);

    const taskId = meshyUploadRes.data.result;
    if (!taskId) {
      return res.status(500).json({ error: "❌ Failed to get task_id from Meshy" });
    }

    console.log("🚀 Task submitted:", taskId);

   
  const response = await axios.get(
    `https://api.meshy.ai/openapi/v1/image-to-3d/${taskId}`,
    { headers }
  );

  console.log(response.data);

    // Cleanup uploaded file
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    // Send back result
    res.json({
      success: true,
      message: "✅ 3D model generated successfully",
      taskId,
      preview: response.data?.preview_image,
      model: {
        glb: response.data?.model_urls?.glb,
        usdz: response.data?.model_urls?.usdz,
      },
    });
  } catch (err) {
    console.error("🔥 Error generating 3D:", err.response?.data || err.message);
    res.status(500).json({
      error: err.response?.data || err.message || "Failed to generate 3D image",
    });
  }
};



function fileToDataURI(filePath, mime) {
  const data = fs.readFileSync(filePath);
  return `data:${mime};base64,${data.toString("base64")}`;
}

const generate_3d = async (req, res) => {
  const tmpPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({ error: "floorplan file is required" });
    }

    const dataURI = fileToDataURI(tmpPath, req.file.mimetype);

    const createResp = await axios.post(
      "https://api.meshy.ai/openapi/v1/image-to-3d",
      {
        image_url: dataURI,
        enable_pbr: true,
        should_remesh: true,
        should_texture: true
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.MESHY_API_KEY}`,
          "Content-Type": "application/json"
        },
        timeout: 600000
      }
    );

    const taskId = createResp.data?.result;
    if (!taskId) {
      return res
        .status(502)
        .json({ error: "No task_id returned from provider", raw: createResp.data });
    }

    const startedAt = Date.now();
    const MAX_WAIT_MS = 8 * 60 * 1000;
    const POLL_INTERVAL_MS = 5000;

    async function pollTask() {
      const r = await axios.get(
        `https://api.meshy.ai/openapi/v1/image-to-3d/${taskId}`,
        {
          headers: { Authorization: `Bearer ${process.env.MESHY_API_KEY}` },
          timeout: 60000
        }
      );
      return r.data;
    }

    let status = "PENDING";
    let last;
    do {
      if (Date.now() - startedAt > MAX_WAIT_MS) {
        return res.status(504).json({ error: "3D conversion timed out", task_id: taskId });
      }
      await new Promise((s) => setTimeout(s, POLL_INTERVAL_MS));
      last = await pollTask();
      status = last?.status || status;
    } while (!["SUCCEEDED", "FAILED", "CANCELED"].includes(status));

    if (status !== "SUCCEEDED") {
      return res
        .status(502)
        .json({ error: `Conversion ${status.toLowerCase()}`, task_id: taskId, raw: last });
    }

    const modelUrls = last?.model_urls || {};
    return res.json({
      success: true,
      status,
      task_id: taskId,
      modelUrls,
      thumbnail: last?.thumbnail_url,
      raw: last
    });
  } catch (err) {
    const msg = err.response?.data || err.message;
    return res.status(500).json({ error: "3D conversion failed", detail: msg });
  } finally {
    if (tmpPath) fs.unlink(tmpPath, () => {});
  }
};






//module exports
module.exports = {
  generate3D_images,
  generate2D_images,
  userLogin,
  getGeneratedImageList,
  getUserById,
  updateUserById,
  verifyOtp,
  getSubscriptionList,
  buySubscription,
  buySubscriptionListByUserId,
  getStatesByCountry,
  getAllCountries,
  getAbout,
  getFAQs,
  getTerms,
  getContacts,
  getQuickNote,
  deleteImage,
  saveImage,
  saveImageList,
  chat,
  ai_responses,
 generate_3dimage,
 generate_3d_image,
 generate3D_single_images,
 generate_3d,
};


