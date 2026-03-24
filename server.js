require("dotenv").config();
const path = require("path");

console.log("========== ENVIRONMENT VARIABLES ==========");
console.log("AWS_REGION:", process.env.AWS_REGION);
console.log("AWS_BUCKET_NAME:", process.env.AWS_BUCKET_NAME);
console.log("AWS_ACCESS_KEY exists:", !!process.env.AWS_ACCESS_KEY);
console.log("AWS_SECRET_KEY exists:", !!process.env.AWS_SECRET_KEY);
console.log("===========================================");

const express = require("express");
const cors = require("cors");

const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

console.log("Express server initialized");

console.log("Creating S3 client...");

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY,
    secretAccessKey: process.env.AWS_SECRET_KEY
  }
});

console.log("S3 Client created successfully");
console.log("S3 Config Region:", process.env.AWS_REGION);

app.get("/", (req,res)=> {
  res.sendFile("./index.html");
});



app.post("/get-signed-url", async (req, res) => {
  console.log("========== SIGNED URL REQUEST ==========");

  try {
    const { fileName, fileType } = req.body;

    if (!fileName || !fileType) {
      console.log("Missing fileName or fileType");
      return res.status(400).json({ error: "fileName and fileType are required" });
    }

    console.log("Generating signed URL for:", fileName, fileType);

    const params = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileName,
      ContentType: fileType
    };

    const command = new PutObjectCommand(params);
    const signedUrl = await getSignedUrl(s3, command, { expiresIn: 3600 }); // 1 hour expiry

    console.log("Signed URL generated successfully");

    res.json({
      signedUrl,
      key: fileName
    });

  } catch (err) {
    console.log("ERROR GENERATING SIGNED URL");
    console.error(err);
    res.status(500).json({ error: "Failed to generate signed URL" });
  }
});

app.listen(3000, () => {
  console.log("==================================");
  console.log("Server running on port 3000");
  console.log("Signed URL endpoint: http://localhost:3000/get-signed-url");
  console.log("==================================");
});