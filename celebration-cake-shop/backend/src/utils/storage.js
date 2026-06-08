let s3 = null;

try {
  const AWS = require('aws-sdk');
  s3 = new AWS.S3({
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region:          process.env.AWS_REGION || 'ap-south-1',
  });
} catch (e) {
  console.warn('aws-sdk not installed — S3 uploads disabled');
}

const uploadToS3 = async (fileBuffer, fileName, mimeType) => {
  if (!s3) throw new Error('S3 not configured');
  const params = {
    Bucket: process.env.AWS_S3_BUCKET,
    Key: `uploads/${Date.now()}-${fileName}`,
    Body: fileBuffer,
    ContentType: mimeType,
    ACL: 'public-read',
  };
  const result = await s3.upload(params).promise();
  return result.Location;
};

const deleteFromS3 = async (fileUrl) => {
  if (!s3) return;
  const key = fileUrl.split('.amazonaws.com/')[1];
  await s3.deleteObject({ Bucket: process.env.AWS_S3_BUCKET, Key: key }).promise();
};

module.exports = { uploadToS3, deleteFromS3 };
