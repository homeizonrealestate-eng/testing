
const mongoose=require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  planName: {
    type: String,
    required: true
  },
  type:{
  type: String,
  required: true
  },
  monthly:[{twod_price:{
    type: Number,
    required: true
  },
  threed_price:{
    type: Number,
    required: true
  },
  threed_price_and_ar:{
    type: Number,
    required: false
  },}],
   yearly:[{
    twod_price:{
    type: Number,
    required: true
  },
  threed_price:{
    type: Number,
    required: true
  },
  threed_price_and_ar:{
    type: Number,
    required: false
  },}],
  status: {
    type: String,
    enum: ['active', 'deactive'],
    default: 'active'
  },

});

const faqSchema = new mongoose.Schema({
  question: String,
  answer: String,
}, { timestamps: true });

const aboutSchema = new mongoose.Schema({
  title: String,
  content: String,
}, { timestamps: true });

const termsAndCondictionSchema = new mongoose.Schema({
  title: String,
  content: String,
}, { timestamps: true });

const contactSchema = new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  whatsAppNumber: String,
}, { timestamps: true });


const quickNoteSchema = new mongoose.Schema({
  image: String,
  title: String,
  text: String,
}, { timestamps: true });



const subscriptionModel= mongoose.model('Subscription', subscriptionSchema);
const faqModel = mongoose.model("FAQ", faqSchema);
const aboutModel = mongoose.model("About", aboutSchema);
const contactModel = mongoose.model("Contact", contactSchema);
const quickNoteModel = mongoose.model('QuickNote', quickNoteSchema);
const termsAndCondictionModel = mongoose.model('termsAndCondiction', termsAndCondictionSchema);

//exports
module.exports={
    subscriptionModel,
    faqModel,
    aboutModel,
    contactModel,
    quickNoteModel,
    termsAndCondictionModel,
   



}