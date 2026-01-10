# Quick Start Guide: SMS Photo Cloud Storage

This guide will help you set up the SMS photo receiving and cloud storage system in under 15 minutes.

## Step 1: Install Dependencies (2 minutes)

```bash
npm install
```

## Step 2: Set Up AWS S3 (5 minutes)

1. Log into [AWS Console](https://console.aws.amazon.com/)
2. Navigate to **S3** service
3. Click **Create bucket**
   - Bucket name: `my-sms-photos` (must be globally unique)
   - Region: Choose closest to you
   - Keep default settings
   - Click **Create bucket**

4. Create IAM User for API access:
   - Go to **IAM** → **Users** → **Create user**
   - Username: `sms-photo-uploader`
   - Attach policy: **AmazonS3FullAccess** (or create custom policy from README)
   - Create user and **save the Access Key ID and Secret Access Key**

## Step 3: Set Up Twilio (5 minutes)

1. Sign up at [Twilio](https://www.twilio.com/try-twilio) (free trial available)
2. Get a phone number:
   - Go to **Phone Numbers** → **Manage** → **Buy a number**
   - Choose a number with SMS and MMS capabilities
   - Purchase the number
3. Save your credentials:
   - Find your **Account SID** and **Auth Token** in the [Twilio Console](https://console.twilio.com/)

## Step 4: Configure Environment (2 minutes)

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your credentials:
   ```bash
   # Twilio
   TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   TWILIO_AUTH_TOKEN=your_auth_token_here

   # AWS
   AWS_ACCESS_KEY_ID=AKIAxxxxxxxxxxxxxxxx
   AWS_SECRET_ACCESS_KEY=your_secret_key_here
   AWS_REGION=us-east-1
   AWS_S3_BUCKET_NAME=my-sms-photos
   ```

## Step 5: Expose Your Server (3 minutes)

For local testing, use ngrok:

```bash
# Install ngrok from https://ngrok.com/download
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.io`)

## Step 6: Configure Twilio Webhook (2 minutes)

1. Go to [Twilio Console](https://console.twilio.com/) → **Phone Numbers** → **Manage** → **Active numbers**
2. Click on your phone number
3. Scroll to **Messaging Configuration**
4. Under **A MESSAGE COMES IN**:
   - Select **Webhook**
   - Enter: `https://abc123.ngrok.io/sms` (use your ngrok URL)
   - HTTP POST
5. Click **Save**

## Step 7: Start the Server (1 minute)

```bash
npm start
```

You should see:
```
🚀 Server running on port 3000
📱 SMS webhook endpoint: http://localhost:3000/sms
💾 S3 Bucket: my-sms-photos
```

## Step 8: Test It! (1 minute)

1. **Send a photo via text** to your Twilio number
2. **Check your phone** for a confirmation SMS
3. **View uploaded photos**:
   - Open: http://localhost:3000/api/photos
   - Or check your S3 bucket in AWS Console

## Troubleshooting

### "403 Forbidden" from S3
- Check your AWS credentials in `.env`
- Verify IAM user has S3 write permissions
- Ensure bucket name is correct

### "Not receiving SMS"
- Verify ngrok is running
- Check Twilio webhook URL is correct (must be HTTPS)
- Look at Twilio debugger: https://console.twilio.com/monitor/logs/debugger

### "Server crashes on photo upload"
- Check server logs: `npm start`
- Verify all environment variables are set
- Test with: `curl http://localhost:3000/health`

## Production Deployment

For production, deploy to:
- **Heroku**: `git push heroku main`
- **AWS EC2**: Use PM2 for process management
- **DigitalOcean**: Deploy as Node.js app
- **Vercel/Netlify**: Use serverless functions

Make sure to:
1. Set environment variables in your hosting platform
2. Use the production URL in Twilio webhook (not ngrok)
3. Enable Twilio request validation: `VALIDATE_TWILIO=true`

## What's Next?

- View all photos: http://localhost:3000/api/photos
- Check server health: http://localhost:3000/health
- Access photos in S3: AWS Console → S3 → your-bucket → sms-photos/

## Support

Need help? Check:
- Main README.md for detailed documentation
- Twilio docs: https://www.twilio.com/docs/sms
- AWS S3 docs: https://docs.aws.amazon.com/s3/

Enjoy your SMS photo cloud storage system! 📸☁️
