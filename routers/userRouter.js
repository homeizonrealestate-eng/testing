const express=require('express');
const router=express();
const userController=require('./../controllers/userController');
const upload=require('./../middlewares/uploadFile');
const auth=require('./../middlewares/userAuth');

router.post("/generate2D_images",upload.fields([
     { name: 'roomUrl', maxCount: 1 },
     { name: 'furnitureUrl',maxCount: 1 },

]),userController.generate2D_images);

router.post("/userLogin",userController.userLogin);
router.post("/getGeneratedImageList",userController.getGeneratedImageList);
router.post("/updateUserById",userController.updateUserById);
router.post("/getUserById",userController.getUserById);
router.post("/verifyOtp",userController.verifyOtp);
router.post("/getSubscriptionList",userController.getSubscriptionList);
router.post("/buySubscription",userController.buySubscription);
router.post("/buySubscriptionListByUserId",userController.buySubscriptionListByUserId);
router.post("/getStatesByCountry",userController.getStatesByCountry);
router.get("/getAllCountries",userController.getAllCountries);
router.get("/getAbout",userController.getAbout);
router.get("/getFAQs",userController.getFAQs);
router.get("/getTerms",userController.getTerms);
router.get("/getContacts",userController.getContacts);
router.get("/getQuickNote",userController.getQuickNote);
 router.post("/deleteImage",userController.deleteImage);
router.post("/saveImage",userController.saveImage);
router.post("/saveImageList",userController.saveImageList);
router.post("/chat",userController.chat);
router.get("/ai_responses",userController.ai_responses);
router.post("/generate_3d_image",userController.generate_3d_image);
router.post("/generate_3dimage",upload.single('image'),userController.generate3D_images);
router.post("/generate3D_single_images",upload.single('roomUrl'),userController.generate3D_single_images);
router.post("/generate_3d",upload.single('floorplan'),userController.generate_3d);


//module exports
module.exports=router;
