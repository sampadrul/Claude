const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const weatherDisplay = document.getElementById('weatherDisplay');

const weatherIcons = {
    0: '☀️',
    1: '🌤️',
    2: '⛅',
    3: '☁️',
    45: '🌫️',
    48: '🌫️',
    51: '🌦️',
    53: '🌦️',
    55: '🌦️',
    61: '🌧️',
    63: '🌧️',
    65: '🌧️',
    71: '🌨️',
    73: '🌨️',
    75: '🌨️',
    77: '❄️',
    80: '🌧️',
    81: '🌧️',
    82: '⛈️',
    85: '🌨️',
    86: '🌨️',
    95: '⛈️',
    96: '⛈️',
    99: '⛈️'
};

const weatherDescriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
};

searchBtn.addEventListener('click', () => {
    const city = cityInput.value.trim();
    if (city) {
        getWeatherByCity(city);
    }
});

cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = cityInput.value.trim();
        if (city) {
            getWeatherByCity(city);
        }
    }
});

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                getWeatherByCoordinates(
                    position.coords.latitude,
                    position.coords.longitude
                );
            },
            (err) => {
                showError('Unable to get your location. Please enter a city name.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser.');
    }
});

async function getWeatherByCity(city) {
    showLoading();

    try {
        const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
        const geocodeResponse = await fetch(geocodeUrl);
        const geocodeData = await geocodeResponse.json();

        if (!geocodeData.results || geocodeData.results.length === 0) {
            showError(`City "${city}" not found. Please try another city.`);
            return;
        }

        const location = geocodeData.results[0];
        await getWeatherByCoordinates(location.latitude, location.longitude, location.name, location.country);
    } catch (err) {
        showError('Failed to fetch weather data. Please try again.');
        console.error(err);
    }
}

async function getWeatherByCoordinates(lat, lon, cityName = null, country = null) {
    try {
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

        const weatherResponse = await fetch(weatherUrl);
        const weatherData = await weatherResponse.json();

        if (!cityName) {
            const reverseGeocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?latitude=${lat}&longitude=${lon}&count=1&language=en&format=json`;
            const reverseResponse = await fetch(reverseGeocodeUrl);
            const reverseData = await reverseResponse.json();

            if (reverseData.results && reverseData.results.length > 0) {
                cityName = reverseData.results[0].name;
                country = reverseData.results[0].country;
            } else {
                cityName = `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
            }
        }

        displayWeather(weatherData, cityName, country);
    } catch (err) {
        showError('Failed to fetch weather data. Please try again.');
        console.error(err);
    }
}

function displayWeather(data, cityName, country) {
    const current = data.current;
    const daily = data.daily;

    document.getElementById('cityName').textContent = country ? `${cityName}, ${country}` : cityName;
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    document.getElementById('currentTemp').textContent = Math.round(current.temperature_2m);
    document.getElementById('weatherIcon').textContent = weatherIcons[current.weather_code] || '🌤️';
    document.getElementById('weatherDescription').textContent = weatherDescriptions[current.weather_code] || 'Unknown';

    document.getElementById('feelsLike').textContent = `${Math.round(current.apparent_temperature)}°C`;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('windSpeed').textContent = `${current.wind_speed_10m} km/h`;
    document.getElementById('precipitation').textContent = `${current.precipitation} mm`;

    displayForecast(daily);

    hideLoading();
    weatherDisplay.classList.remove('hidden');
}

function displayForecast(daily) {
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = '';

    for (let i = 0; i < 7 && i < daily.time.length; i++) {
        const date = new Date(daily.time[i]);
        const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });

        const forecastDay = document.createElement('div');
        forecastDay.className = 'forecast-day';
        forecastDay.innerHTML = `
            <div class="day-name">${dayName}</div>
            <div class="forecast-icon">${weatherIcons[daily.weather_code[i]] || '🌤️'}</div>
            <div class="temp-range">
                <span class="temp-high">${Math.round(daily.temperature_2m_max[i])}°</span> /
                <span class="temp-low">${Math.round(daily.temperature_2m_min[i])}°</span>
            </div>
        `;
        forecastContainer.appendChild(forecastDay);
    }
}

function showLoading() {
    loading.classList.remove('hidden');
    error.classList.add('hidden');
    weatherDisplay.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    hideLoading();
    error.textContent = message;
    error.classList.remove('hidden');
    weatherDisplay.classList.add('hidden');
}

window.addEventListener('load', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                getWeatherByCoordinates(
                    position.coords.latitude,
                    position.coords.longitude
                );
            },
            () => {
                cityInput.value = 'London';
                getWeatherByCity('London');
            }
        );
    } else {
        cityInput.value = 'London';
        getWeatherByCity('London');
    }
});
