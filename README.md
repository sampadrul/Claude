# Daily Weather Website + SMS Photo Cloud Storage

A combined application featuring:
1. A beautiful and responsive weather website that shows current weather conditions and a 7-day forecast
2. An SMS-based photo receiving service that automatically saves photos to cloud storage

## Features

### Weather App
- **Current Weather**: Displays real-time temperature, weather conditions, humidity, wind speed, and precipitation
- **7-Day Forecast**: Shows weather predictions for the next week
- **Location Search**: Search weather by city name
- **Geolocation**: Automatically detect and display weather for your current location
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Free API**: Uses Open-Meteo API (no API key required)

### SMS Photo Cloud Storage
- **SMS/MMS Integration**: Receive photos via text message using Twilio
- **Automatic Cloud Upload**: Photos are automatically saved to AWS S3
- **Organized Storage**: Photos are stored with timestamps and sender information
- **Instant Confirmation**: Receive SMS confirmation when photos are saved
- **Management Dashboard**: Web interface to manage contacts and view photos
- **Phone Number Management**: Add, view, and delete phone numbers
- **Outbound Messaging**: Send photo requests to contacts
- **Photo Gallery**: View all received photos organized by sender
- **Filtering**: Filter photos by phone number
- **API Access**: RESTful API for programmatic access

## Setup

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Twilio account with a phone number
- AWS account with S3 access

### Installation

1. **Clone and install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your credentials:
   - Get Twilio credentials from: https://console.twilio.com/
   - Get AWS credentials from: https://console.aws.amazon.com/iam/
   - Create an S3 bucket in your AWS Console

3. **Set up Twilio webhook**:
   - Go to your Twilio phone number configuration
   - Under "Messaging", set the webhook URL to: `https://your-domain.com/sms`
   - For local testing, use ngrok: `ngrok http 3000` and use the ngrok URL

4. **Configure AWS S3**:
   - Create an S3 bucket in your AWS Console
   - Set up IAM user with S3 write permissions
   - Add the bucket name to your `.env` file

5. **Start the server**:
   ```bash
   npm start
   ```

   For development with auto-reload:
   ```bash
   npm run dev
   ```

### AWS IAM Permissions

Your IAM user needs these S3 permissions:
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket-name/*",
        "arn:aws:s3:::your-bucket-name"
      ]
    }
  ]
}
```

### Testing Locally with ngrok

For local development, use ngrok to expose your localhost:

```bash
# Install ngrok: https://ngrok.com/
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# Configure this URL in Twilio: https://abc123.ngrok.io/sms
```

## How to Use

### Weather App

1. **Open the website**: Simply open `index.html` in your web browser or visit http://localhost:3000

2. **View weather by location**:
   - Click the "📍 Use My Location" button to automatically fetch weather for your current location
   - Or enter a city name in the search box and click "Search"

3. **View details**:
   - Current temperature and weather conditions
   - Feels like temperature
   - Humidity percentage
   - Wind speed
   - Precipitation amount
   - 7-day forecast with high/low temperatures

### SMS Photo Storage Dashboard

1. **Access the dashboard**: Visit http://localhost:3000/dashboard.html

2. **Manage phone numbers**:
   - Add phone numbers with optional names
   - View all registered contacts
   - See photo count for each contact
   - Delete contacts as needed

3. **Request photos**:
   - Select a contact from the dropdown
   - Type your message (or use the default template)
   - Click "Send Request" to text them
   - They'll receive your message and can reply with photos

4. **View photo gallery**:
   - Browse all received photos
   - Filter by phone number/sender
   - Click on any photo to view full size
   - See sender name, date, and filename for each photo

5. **Receive photos** (automatic):
   - When someone texts a photo to your Twilio number
   - The system automatically saves it to S3
   - Photo appears in the dashboard gallery
   - Sender receives a confirmation SMS

## Files

### Frontend (Weather App)
- `index.html` - Main HTML structure
- `styles.css` - CSS styling and responsive design
- `script.js` - JavaScript for fetching and displaying weather data

### Frontend (SMS Dashboard)
- `dashboard.html` - Photo management dashboard interface
- `dashboard.css` - Dashboard styling and responsive design
- `dashboard.js` - Dashboard JavaScript for API interactions

### Backend (SMS Photo Storage)
- `server.js` - Express server with SMS webhook, S3 integration, and REST API
- `package.json` - Node.js dependencies and scripts
- `.env.example` - Environment variables template
- `.env` - Your configuration (create from .env.example, not tracked in git)
- `data/` - Local storage for phone numbers and photo metadata (auto-created)

## Technologies Used

### Frontend
- HTML5
- CSS3 (with Flexbox and Grid)
- Vanilla JavaScript (ES6+)
- [Open-Meteo API](https://open-meteo.com/) - Free weather API
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) - For city name to coordinates conversion

### Backend
- Node.js + Express.js
- Twilio API (SMS/MMS)
- AWS S3 (Cloud Storage)
- axios (HTTP client)
- dotenv (Environment configuration)

## Browser Support

Works on all modern browsers including:
- Chrome
- Firefox
- Safari
- Edge

## Privacy

This website:
- Does not collect or store any personal data
- Only requests location access when you click "Use My Location"
- Makes direct API calls to Open-Meteo (no intermediary servers)

## License

Free to use and modify for personal and commercial projects.
