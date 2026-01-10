require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const twilio = require('twilio');
const AWS = require('aws-sdk');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Serve static files (for the weather app frontend)
app.use(express.static(__dirname));

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;
const FOLDER_PREFIX = process.env.S3_FOLDER_PREFIX || 'sms-photos/';

// Twilio webhook validation (optional but recommended for production)
const validateTwilioRequest = (req, res, next) => {
  if (process.env.VALIDATE_TWILIO === 'true') {
    const twilioSignature = req.headers['x-twilio-signature'];
    const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

    const requestIsValid = twilio.validateRequest(
      process.env.TWILIO_AUTH_TOKEN,
      twilioSignature,
      url,
      req.body
    );

    if (!requestIsValid) {
      return res.status(403).send('Forbidden - Invalid Twilio signature');
    }
  }
  next();
};

// Helper function to download image from URL
async function downloadImage(url) {
  try {
    const response = await axios.get(url, {
      responseType: 'arraybuffer',
      auth: {
        username: process.env.TWILIO_ACCOUNT_SID,
        password: process.env.TWILIO_AUTH_TOKEN
      }
    });
    return {
      data: response.data,
      contentType: response.headers['content-type']
    };
  } catch (error) {
    console.error('Error downloading image:', error.message);
    throw error;
  }
}

// Helper function to upload to S3
async function uploadToS3(fileBuffer, fileName, contentType) {
  const params = {
    Bucket: BUCKET_NAME,
    Key: `${FOLDER_PREFIX}${fileName}`,
    Body: fileBuffer,
    ContentType: contentType,
    ACL: 'private' // Change to 'public-read' if you want public access
  };

  try {
    const result = await s3.upload(params).promise();
    console.log('Successfully uploaded to S3:', result.Location);
    return result;
  } catch (error) {
    console.error('Error uploading to S3:', error.message);
    throw error;
  }
}

// Helper function to generate unique filename
function generateFileName(originalUrl, fromNumber) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const sanitizedNumber = fromNumber.replace(/[^0-9]/g, '');
  const extension = path.extname(originalUrl) || '.jpg';
  return `${sanitizedNumber}_${timestamp}${extension}`;
}

// Webhook endpoint for receiving SMS/MMS
app.post('/sms', validateTwilioRequest, async (req, res) => {
  try {
    const { From, Body, NumMedia, MessageSid } = req.body;

    console.log(`\n📱 New message from ${From}`);
    console.log(`Message: ${Body || '(no text)'}`);
    console.log(`Number of media: ${NumMedia || 0}`);

    const twiml = new twilio.twiml.MessagingResponse();

    // Check if message contains media (photos)
    if (parseInt(NumMedia) > 0) {
      const uploadedFiles = [];

      // Process each media file
      for (let i = 0; i < parseInt(NumMedia); i++) {
        const mediaUrl = req.body[`MediaUrl${i}`];
        const mediaContentType = req.body[`MediaContentType${i}`];

        console.log(`📸 Processing media ${i + 1}/${NumMedia}`);
        console.log(`Media URL: ${mediaUrl}`);
        console.log(`Content Type: ${mediaContentType}`);

        try {
          // Download the image from Twilio
          const { data, contentType } = await downloadImage(mediaUrl);

          // Generate filename
          const fileName = generateFileName(mediaUrl, From);

          // Upload to S3
          const s3Result = await uploadToS3(data, fileName, contentType);

          uploadedFiles.push({
            fileName,
            s3Location: s3Result.Location,
            size: data.length
          });

          console.log(`✅ Successfully saved: ${fileName}`);
        } catch (error) {
          console.error(`❌ Error processing media ${i + 1}:`, error.message);
          twiml.message(`Error saving photo ${i + 1}: ${error.message}`);
        }
      }

      // Send confirmation response
      if (uploadedFiles.length > 0) {
        const fileNames = uploadedFiles.map(f => f.fileName).join(', ');
        twiml.message(`✅ Successfully saved ${uploadedFiles.length} photo(s) to cloud storage!\n\nFiles: ${fileNames}`);
      } else {
        twiml.message('❌ Failed to save photos. Please try again.');
      }
    } else {
      // No media attached
      twiml.message('📷 Please send a photo! I\'ll save it to cloud storage for you.');
    }

    // Set response header and send TwiML
    res.type('text/xml');
    res.send(twiml.toString());

  } catch (error) {
    console.error('Error processing webhook:', error);
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message('❌ Server error. Please try again later.');
    res.type('text/xml');
    res.send(twiml.toString());
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SMS Photo Cloud Storage',
    timestamp: new Date().toISOString(),
    configuration: {
      s3Bucket: BUCKET_NAME,
      s3Folder: FOLDER_PREFIX,
      twilioValidation: process.env.VALIDATE_TWILIO === 'true'
    }
  });
});

// List recent uploads endpoint (optional)
app.get('/api/photos', async (req, res) => {
  try {
    const params = {
      Bucket: BUCKET_NAME,
      Prefix: FOLDER_PREFIX,
      MaxKeys: 50
    };

    const data = await s3.listObjectsV2(params).promise();

    const photos = data.Contents.map(item => ({
      fileName: item.Key.replace(FOLDER_PREFIX, ''),
      size: item.Size,
      lastModified: item.LastModified,
      url: `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || 'us-east-1'}.amazonaws.com/${item.Key}`
    }));

    res.json({
      count: photos.length,
      photos
    });
  } catch (error) {
    console.error('Error listing photos:', error);
    res.status(500).json({ error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📱 SMS webhook endpoint: http://localhost:${PORT}/sms`);
  console.log(`💾 S3 Bucket: ${BUCKET_NAME || 'NOT CONFIGURED'}`);
  console.log(`📁 S3 Folder: ${FOLDER_PREFIX}`);
  console.log(`\n⚙️  Configuration status:`);
  console.log(`   AWS: ${process.env.AWS_ACCESS_KEY_ID ? '✅' : '❌'}`);
  console.log(`   Twilio: ${process.env.TWILIO_ACCOUNT_SID ? '✅' : '❌'}`);
  console.log(`   S3 Bucket: ${BUCKET_NAME ? '✅' : '❌'}`);
  console.log(`\n📖 Visit http://localhost:${PORT}/health for status\n`);
});
