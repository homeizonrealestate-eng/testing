//import expresss
const express=require("express");
const router = express.Router();
const adminController=require("./../controllers/adminController");
const auth =require('./../middlewares/adminAuth');
const upload=require("./../middlewares/uploadFile");



router.post("/createSubscription",auth,adminController.createSubscription);
router.get("/subscriptionList",auth,adminController.subscriptionList);
router.get("/userList",auth,adminController.userList);
router.get("/userDetails/:userId",auth,adminController.userDetails);
router.post("/adminLogin",adminController.adminLogin);
router.post("/createAdmin",adminController.createAdmin);
router.post("/activeAndDeactiveUser",auth,adminController.activeAndDeactiveUser);
router.get("/getSubscription/:id",auth,adminController.getSubscription);
router.post("/about",auth,adminController.about);
router.get("/getAbout",auth,adminController.getAbout);
router.post("/addFAQ",auth,adminController.addFAQ);
router.get("/getFAQs",auth,adminController.getFAQs);
router.delete("/deleteFAQ/:id",auth,adminController.deleteFAQ);
router.get("/getContacts",auth,adminController.getContacts);
router.post("/submitContact",auth,adminController.submitContact);
router.get("/getTerms",auth,adminController.getTerms);
router.post("/createOrUpdateTerms",auth,adminController.createOrUpdateTerms);
router.put("/updateFAQ/:id",auth,adminController.updateFAQ);
router.post("/addQuickNote",upload.single('image'),auth,adminController.addQuickNote);
router.get("/getQuickNoteById/:id",auth,adminController.getQuickNoteById);
router.put("/updateQuickNoteById/:id",upload.single('image'),auth,adminController.updateQuickNoteById);
router.get("/getQuickNote",auth,adminController.getQuickNote);
router.delete("/deleteQuickNoteById/:id",auth,adminController.deleteQuickNoteById);
router.get("/getMembershipPlanList",auth,adminController.getMembershipPlanList);
router.post("/buySubscriptionListByUserId",auth,adminController.buySubscriptionListByUserId);
router.get("/getAllTransactions",auth,adminController.getAllTransactions);
router.get("/getMembershipDetails/:id",auth,adminController.getMembershipDetails);
router.get("/dashboardData",auth,adminController.dashboardData);
router.get("/getRevenueStats",auth,adminController.getRevenueStats);
router.get("/getMembershipStats",auth,adminController.getMembershipStats);
router.get("/getUserReligionStats",auth,adminController.getUserReligionStats);
router.get("/saveImageList",adminController.saveImageList);
router.get("/getMembershipPlanListByUser",adminController.getMembershipPlanListByUser);




//module.exports
module.exports=router;