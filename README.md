# Daily Weather Website

A beautiful and responsive weather website that shows current weather conditions and a 7-day forecast.

## Features

- **Current Weather**: Displays real-time temperature, weather conditions, humidity, wind speed, and precipitation
- **7-Day Forecast**: Shows weather predictions for the next week
- **Location Search**: Search weather by city name
- **Geolocation**: Automatically detect and display weather for your current location
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Free API**: Uses Open-Meteo API (no API key required)

## How to Use

1. **Open the website**: Simply open `index.html` in your web browser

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

## Files

- `index.html` - Main HTML structure
- `styles.css` - CSS styling and responsive design
- `script.js` - JavaScript for fetching and displaying weather data

## Technologies Used

- HTML5
- CSS3 (with Flexbox and Grid)
- Vanilla JavaScript (ES6+)
- [Open-Meteo API](https://open-meteo.com/) - Free weather API
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) - For city name to coordinates conversion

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
