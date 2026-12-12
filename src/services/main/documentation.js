import cloudinary from "../../database/config/cloudinary.js";
import uploadToCloudinary from "../../database/config/cloudinaryUpload.js";
import connection from "../../database/utils/connection.js";

import * as q from "../../database/models/document.js";
import { fileTypeFromBuffer } from "file-type";

export const uploadSingleDoc = async (data) => {
  const { captainId, documentType, file, type } = data;
  if (!captainId || !documentType || !file || !type) {
    console.log(`captainId,documentType,file and type are required.`);
    return {
      statusCode: 400,
      body: {
        success: false,
        message: `captainId,documentType,file and type are required.`,
      },
    };
  }
  const normalizedDocumentType = documentType.toUpperCase();
  let reader;
  let writer;
  let lockAcquired = false;
  let lockName;
  let uploadedAsset;
  try {
    lockName = `Sarthi_${captainId}_${normalizedDocumentType}`; //this is the unique loc for each captain and document type which will prevent the
    //recurring submisson of a single document at one instance.

    //acquire the lock
    writer = await connection.getWriterConnection(type);
    const [locResult] = await writer.query(
      `SELECT GET_LOCK(?,10) AS lockAcquired`,
      [lockName],
    );
    if (locResult[0].lockAcquired !== 1) {
      console.log(`Another processing request is running.`);
      return {
        statusCode: 409,
        body: {
          success: false,
          message: `Another upload request is already processing.Please try again.`,
        },
      };
    }
    lockAcquired = true;
    const [captainRows] = await writer.query(q.checkCaptainAccountQuery, [captainId]);
    if (!captainRows.length) {
      console.log(`Captain does not exist.`);
      return {
        statusCode: 403,
        body: {
          success: false,
          message: `Inavlid Captain.`,
        },
      };
    }
    const [validateDocument] = await writer.query(q.getRequiredDocumentQuery, [
      normalizedDocumentType,
    ]);
    if (!validateDocument.length) {
      console.log(`Unknown Document Type.`);
      return {
        statusCode: 400,
        body: {
          success: false,
          message: `Unknown Document Type.`,
        },
      };
    }
    const [oldDocumentEntry] = await writer.query(
      q.getExistingCaptainDocumentQuery,
      [captainId, documentType],
    );
    if (oldDocumentEntry.length > 0) {
      const existingDocument = oldDocumentEntry[0];
      if (
        ["APPROVED", "PENDING"].includes(existingDocument.verification_status)
      ) {
        console.log(
          `Document verfication is ${existingDocument.verification_status}`,
        );
        return {
          statusCode: 409,
          body: {
            success: false,
            message:
              existingDocument.verification_status === "PENDING"
                ? "Document is already submitted and waiting for verification."
                : "Document is already approved.",
            data: {
              documentType: normalizedDocumentType,
              verificationSstatus: existingDocument.verification_status,
            },
          },
        };
      }
    }
    const detectedFile = await fileTypeFromBuffer(file.buffer);
    const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
    if (!detectedFile || !allowedTypes.includes(detectedFile.mime)) {
      return {
        statusCode: 400,
        body: {
          success: false,
          message: "Invalid file. Upload a valid JPG, PNG or PDF.",
        },
      };
    }

    if (
      normalizedDocumentType === "PROFILE_PHOTO" &&
      !["image/jpeg", "image/png"].includes(detectedFile.mime)
    ) {
      return {
        statusCode: 400,
        body: {
          success: false,
          message: "Profile photo must be JPG or PNG.",
        },
      };
    }
    const resourceType =
      detectedFile.mime === "application/pdf" ? "raw" : "image";
    uploadedAsset = await uploadToCloudinary(
      file.buffer,
      documentType,
      captainId,
      resourceType,
      detectedFile.ext,
    );
    //Insert doc data in database:
    await writer.query(q.uploadCaptainDocumentQuery, [
      captainId,
      documentType,
      uploadedAsset.public_id,
      uploadedAsset.secure_url,
      resourceType,
      detectedFile.ext,
      file.size,
    ]);

    if (oldDocumentEntry.length > 0) {
      // we are deleting old document entry from the cloudinary DB
      const oldDocument = oldDocumentEntry[0];
      try {
        await cloudinary.uploader.destroy(oldDocument.cloudinary_public_id, {
          resource_type: oldDocument.resource_type,
          type: "authenticated",
        });
      } catch (error) {
        console.log("Old document cleanup failed:", cleanupError);
      }
    }
    return {
      statusCode: 200,
      body: {
        success: true,
        message: `Document uploaded successfully. Waiting for verification.`,
        data: {
          documentType: normalizedDocumentType,
          verificationSstatus: "PENDING",
          doc:uploadedAsset.secure_url
        },
      },
    };
  } catch (error) {
    console.error("UPLOAD DOCUMENT ERROR:", error);
    console.error("ERROR MESSAGE:", error.message);
    console.error("ERROR STACK:", error.stack);
    if (uploadedAsset) {
      try {
        await cloudinary.uploader.destroy(uploadedAsset.public_id, {
          resource_type: uploadedAsset.resource_type,
          type: "authenticated",
        });
      } catch (cleanupError) {
        console.log("Cloudinary cleanup error:", cleanupError);
      }
    }
    return {
      statusCode: 500,
      body: {
        success: false,
        message: "Unable to upload captain document.",
      },
    };
  } finally {
    if(lockAcquired && writer){
        try {
            await writer.query(`SELECT RELEASE_LOCK(?)`,[lockName]);
        } catch (releaseError) {
            console.log("Error releasing document upload lock:",releaseError);
        }
        if(writer){
            await writer.end();
        }
    }
  }
};

export const getCaptainDocStatus = async(data)=>{
  const {captainId,type}= data;
  if(!captainId || !type){
     console.log(`captainId and type are required.`);
     return {
      statusCode:400,
      body:{
        success:false,
        message:`captainId and type are required.`
      }
     }
  }
  let reader;
  try {
      reader = await connection.getReaderConnection(type);
      const [captainRow] = await reader.query(q.checkCaptainAccountQuery,[captainId]);
      if(!captainRow.length){
        return {
          statusCode:400,
          body:{
            success:false,
            message:`Inavlid captain account.`
          }
        }
      }
     const [documentRows] = await reader.query(q.getAllCaptainDocumentsQuery,[captainId]);
     const documents = documentRows.map((document)=>({
          documentType:document.document_type,
          documnetName:document.document_name,
          isRequired:document.is_required,
          status:document.verification_status||'NOT UPLOADED',
          rejectionReason:document.rejection_reason?document.rejection_reason:'',
          uploadedAt:document.uploaded_at,
          verifiedAt:document.verified_at
     }));

    const canRide = documents.filter(document => document.isRequired).every(document => document.status === 'APPROVED');

    return {
      statusCode:200,
      body:{
        success:true,
        data:{
          documents,
          canRide
        }
      }
    }
    
  } catch (error) {
      console.log(`Internal server Error.`,error);
      return {
        statusCode:500,
        body:{
          success:false,
          message:`Internal server error.`
        }
      }
  }finally{
     if(reader){
        await reader.end();
     }
  }
}


export default { 
    uploadSingleDoc,
    getCaptainDocStatus
}