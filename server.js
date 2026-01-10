require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const twilio = require('twilio');
const AWS = require('aws-sdk');
const axios = require('axios');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');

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

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

// Data storage paths
const DATA_DIR = path.join(__dirname, 'data');
const PHONE_NUMBERS_FILE = path.join(DATA_DIR, 'phone-numbers.json');
const PHOTO_METADATA_FILE = path.join(DATA_DIR, 'photo-metadata.json');

// Ensure data directory exists
if (!fsSync.existsSync(DATA_DIR)) {
  fsSync.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize data files if they don't exist
if (!fsSync.existsSync(PHONE_NUMBERS_FILE)) {
  fsSync.writeFileSync(PHONE_NUMBERS_FILE, JSON.stringify([], null, 2));
}
if (!fsSync.existsSync(PHOTO_METADATA_FILE)) {
  fsSync.writeFileSync(PHOTO_METADATA_FILE, JSON.stringify([], null, 2));
}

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

// Data management functions
async function readPhoneNumbers() {
  try {
    const data = await fs.readFile(PHONE_NUMBERS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading phone numbers:', error);
    return [];
  }
}

async function writePhoneNumbers(phoneNumbers) {
  try {
    await fs.writeFile(PHONE_NUMBERS_FILE, JSON.stringify(phoneNumbers, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing phone numbers:', error);
    return false;
  }
}

async function readPhotoMetadata() {
  try {
    const data = await fs.readFile(PHOTO_METADATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading photo metadata:', error);
    return [];
  }
}

async function writePhotoMetadata(metadata) {
  try {
    await fs.writeFile(PHOTO_METADATA_FILE, JSON.stringify(metadata, null, 2));
    return true;
  } catch (error) {
    console.error('Error writing photo metadata:', error);
    return false;
  }
}

async function addPhotoMetadata(photo) {
  const metadata = await readPhotoMetadata();
  metadata.push(photo);
  await writePhotoMetadata(metadata);
}

async function getPhoneNumberName(phoneNumber) {
  const phoneNumbers = await readPhoneNumbers();
  const contact = phoneNumbers.find(p => p.number === phoneNumber);
  return contact ? contact.name : phoneNumber;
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

          const photoMetadata = {
            id: `${Date.now()}_${i}`,
            fileName,
            s3Location: s3Result.Location,
            s3Key: s3Result.Key,
            size: data.length,
            contentType,
            fromNumber: From,
            fromName: await getPhoneNumberName(From),
            receivedAt: new Date().toISOString(),
            messageSid: MessageSid
          };

          await addPhotoMetadata(photoMetadata);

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

// List photos with metadata
app.get('/api/photos', async (req, res) => {
  try {
    const { phoneNumber } = req.query;
    let metadata = await readPhotoMetadata();

    // Filter by phone number if specified
    if (phoneNumber) {
      metadata = metadata.filter(p => p.fromNumber === phoneNumber);
    }

    // Sort by most recent first
    metadata.sort((a, b) => new Date(b.receivedAt) - new Date(a.receivedAt));

    // Generate presigned URLs for viewing photos
    const photosWithUrls = await Promise.all(metadata.map(async (photo) => {
      try {
        const url = s3.getSignedUrl('getObject', {
          Bucket: BUCKET_NAME,
          Key: photo.s3Key,
          Expires: 3600 // URL valid for 1 hour
        });
        return { ...photo, url };
      } catch (error) {
        console.error('Error generating URL for', photo.fileName, error);
        return { ...photo, url: null };
      }
    }));

    res.json({
      count: photosWithUrls.length,
      photos: photosWithUrls
    });
  } catch (error) {
    console.error('Error listing photos:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get all phone numbers
app.get('/api/phone-numbers', async (req, res) => {
  try {
    const phoneNumbers = await readPhoneNumbers();

    // Add photo count for each phone number
    const metadata = await readPhotoMetadata();
    const numbersWithCounts = phoneNumbers.map(phone => ({
      ...phone,
      photoCount: metadata.filter(p => p.fromNumber === phone.number).length
    }));

    res.json(numbersWithCounts);
  } catch (error) {
    console.error('Error getting phone numbers:', error);
    res.status(500).json({ error: error.message });
  }
});

// Add phone number
app.post('/api/phone-numbers', async (req, res) => {
  try {
    const { number, name } = req.body;

    if (!number) {
      return res.status(400).json({ error: 'Phone number is required' });
    }

    const phoneNumbers = await readPhoneNumbers();

    // Check if already exists
    if (phoneNumbers.some(p => p.number === number)) {
      return res.status(400).json({ error: 'Phone number already exists' });
    }

    const newPhone = {
      id: Date.now().toString(),
      number,
      name: name || number,
      addedAt: new Date().toISOString()
    };

    phoneNumbers.push(newPhone);
    await writePhoneNumbers(phoneNumbers);

    res.json(newPhone);
  } catch (error) {
    console.error('Error adding phone number:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete phone number
app.delete('/api/phone-numbers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    let phoneNumbers = await readPhoneNumbers();

    phoneNumbers = phoneNumbers.filter(p => p.id !== id);
    await writePhoneNumbers(phoneNumbers);

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting phone number:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send SMS to request photos
app.post('/api/send-sms', async (req, res) => {
  try {
    const { to, message } = req.body;

    if (!to || !message) {
      return res.status(400).json({ error: 'Phone number and message are required' });
    }

    if (!process.env.TWILIO_PHONE_NUMBER) {
      return res.status(500).json({ error: 'Twilio phone number not configured' });
    }

    const result = await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: to
    });

    console.log(`📤 SMS sent to ${to}, SID: ${result.sid}`);

    res.json({
      success: true,
      messageSid: result.sid,
      to: result.to,
      status: result.status
    });
  } catch (error) {
    console.error('Error sending SMS:', error);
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
