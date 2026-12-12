import express from 'express';
const router = express.Router();
import sarthiController from '../../controller/sarthi.js'
import upload from '../../database/config/multer.js';


//signUp API
router.post('/operations/signUp',async(req,res)=>{
    return  sarthiController.signUp(req,res);
})

//login API
router.post('/operations/login',async(req,res)=>{
    return sarthiController.login(req,res);
})

//App Intro record API
router.post('/operations/introStatusUpDate',async(req,res)=>{
    return sarthiController.introApp(req,res);
})

//Driver Document Upload
router.post('/operations/uploadDocumentForVerification',upload.single("file"),async(req,res)=>{
  return sarthiController.uploadDocument(req,res);
});

//getCaptainStatus API
router.post('/operations/getCaptainDocStatus',async(req,res)=>{
   return sarthiController.getCaptainDocStatus(req,res);
})
export default router;




