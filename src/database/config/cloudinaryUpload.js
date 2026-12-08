import cloudinary from "./cloudinary.js";

export const uploadToCloudinary = (
    fileBuffer,
    documentType,
    captainId,
    resourceType,
    extension
) => {

    return new Promise((resolve, reject) => {

        const publicId =
            `captain_${captainId}_${documentType}_${Date.now()}` +
            (resourceType === "raw" ? `.${extension}` : "");

        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "sarthi/captain_documents",

                public_id: publicId,

                resource_type: resourceType,

                type: "authenticated",

                overwrite: false
            },

            (error, result) => {

                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        uploadStream.end(fileBuffer);
    });
};

export default uploadToCloudinary;