/**
 * AWS S3 Storage Utility
 */
const AWS = require('aws-sdk');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'ap-south-1'
});

const BUCKET = process.env.S3_BUCKET || 'celebration-cake-shop';

/**
 * Upload file buffer to S3
 * @param {Express.Multer.File} file
 * @param {string} folder - subfolder in bucket
 * @returns {Promise<string>} - public URL
 */
const uploadToS3 = async (file, folder = 'uploads') => {
  const ext = path.extname(file.originalname);
  const key = `${folder}/${uuidv4()}${ext}`;

  const params = {
    Bucket: BUCKET,
    Key: key,
    Body: file.buffer,
    ContentType: file.mimetype,
    ACL: 'public-read'
  };

  const result = await s3.upload(params).promise();
  return result.Location;
};

/**
 * Delete file from S3 by URL
 */
const deleteFromS3 = async (url) => {
  if (!url || !url.includes(BUCKET)) return;
  try {
    const key = url.split('.amazonaws.com/')[1];
    await s3.deleteObject({ Bucket: BUCKET, Key: key }).promise();
  } catch (err) {
    console.error('S3 delete error:', err.message);
  }
};

module.exports = { uploadToS3, deleteFromS3 };
