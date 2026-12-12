import multer from 'multer';

const storage = multer.memoryStorage();

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "application/pdf"
];

const upload = multer({
    storage:storage,
    limits:{
        fileSize:5*1024*1024, //5MB
        files:1
    },
        fileFilter: (req, file, callback) => {

        if (!allowedMimeTypes.includes(file.mimetype)) {
            return callback(
                new Error("Only JPG, PNG and PDF files are allowed.")
            );
        }

        callback(null, true);
    }
})

export default upload;