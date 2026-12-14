
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchButton = document.getElementById("search-btn");
const unitSelect = document.getElementById("unit-select");
const daySelect = document.getElementById("day-select");

const statusText = document.getElementById("status");

let weatherData = null;
let selectedLocation = null;

// Convert weather codes into descriptions and icons
function getWeatherInfo(code) {
  const conditions = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Rime Fog", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Heavy Drizzle", "🌧️"],
    61: ["Light Rain", "🌦️"],
    63: ["Rain", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Light Snow", "🌨️"],
    73: ["Snow", "❄️"],
    75: ["Heavy Snow", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Heavy Showers", "🌧️"],
    82: ["Violent Showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with Hail", "⛈️"],
    99: ["Heavy Thunderstorm", "⛈️"]
  };

  return conditions[code] || ["Unknown", "🌡️"];
}

// Format a date into a readable day
function formatDay(dateString) {
  return new Date(dateString + "T12:00:00")
    .toLocaleDateString("en-US", { weekday: "short" });
}

// Format the current date
function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// Search for a city
async function searchCity(city) {
  try {
    statusText.textContent = "Searching for city...";
    searchButton.disabled = true;

    const geoURL =
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const geoResponse = await fetch(geoURL);

    if (!geoResponse.ok) {
      throw new Error("Unable to search for the city.");
    }

    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error("City not found. Try another location.");
    }

    const location = geoData.results[0];

    selectedLocation = {
      name: location.name,
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      timezone: location.timezone
    };

    await getWeather();

  } catch (error) {
    statusText.textContent = error.message;
  } finally {
    searchButton.disabled = false;
  }
}

// Fetch weather information
async function getWeather() {
  if (!selectedLocation) return;

  try {
    statusText.textContent = "Loading weather information...";

    const unit = unitSelect.value;

    const weatherURL =
      `https://api.open-meteo.com/v1/forecast?latitude=${selectedLocation.latitude}` +
      `&longitude=${selectedLocation.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&temperature_unit=${unit}` +
      `&wind_speed_unit=${unit === "celsius" ? "kmh" : "mph"}` +
      `&timezone=auto&forecast_days=7`;

    const response = await fetch(weatherURL);

    if (!response.ok) {
      throw new Error("Unable to fetch weather data.");
    }

    weatherData = await response.json();

    displayCurrentWeather();
    displayDailyForecast();
    populateDaySelector();

    statusText.textContent = "";

  } catch (error) {
    statusText.textContent = error.message;
  }
}

// Display current weather
function displayCurrentWeather() {
  const current = weatherData.current;
  const unit = unitSelect.value === "celsius" ? "°C" : "°F";
  const windUnit = unitSelect.value === "celsius" ? "km/h" : "mph";

  const [description, icon] =
    getWeatherInfo(current.weather_code);

  document.getElementById("city-name").textContent =
    `${selectedLocation.name}, ${selectedLocation.country}`;

  document.getElementById("current-date").textContent =
    formatDate(current.time);

  document.getElementById("main-icon").textContent = icon;

  document.getElementById("temperature").textContent =
    Math.round(current.temperature_2m);

  document.getElementById("temperature-unit").textContent = unit;

  document.getElementById("weather-description").textContent =
    description;

  document.getElementById("feels-like").textContent =
    `${Math.round(current.apparent_temperature)}${unit}`;

  document.getElementById("humidity").textContent =
    `${current.relative_humidity_2m}%`;

  document.getElementById("wind").textContent =
    `${current.wind_speed_10m} ${windUnit}`;

  document.getElementById("precipitation").textContent =
    `${current.precipitation} mm`;
}

// Display 7-day forecast
function displayDailyForecast() {
  const daily = weatherData.daily;
  const container = document.getElementById("daily-forecast");

  const unit = unitSelect.value === "celsius" ? "°C" : "°F";

  container.innerHTML = "";

  daily.time.forEach((date, index) => {
    const [description, icon] =
      getWeatherInfo(daily.weather_code[index]);

    const card = document.createElement("div");
    card.className = "day-card";

    const day = document.createElement("p");
    day.textContent = formatDay(date);

    const weatherIcon = document.createElement("div");
    weatherIcon.className = "day-icon";
    weatherIcon.textContent = icon;
    weatherIcon.title = description;

    const high = document.createElement("strong");
    high.textContent =
      `${Math.round(daily.temperature_2m_max[index])}${unit}`;

    const low = document.createElement("p");
    low.className = "low";
    low.textContent =
      `${Math.round(daily.temperature_2m_min[index])}${unit}`;

    card.append(day, weatherIcon, high, low);
    container.appendChild(card);
  });
}

// Populate day selector
function populateDaySelector() {
  const dates = weatherData.daily.time;

  daySelect.innerHTML = "";

  dates.forEach((date, index) => {
    const option = document.createElement("option");

    option.value = date;
    option.textContent =
      index === 0 ? "Today" : formatDay(date);

    daySelect.appendChild(option);
  });

  displayHourlyForecast();
}

// Display hourly forecast for selected day
function displayHourlyForecast() {
  const hourly = weatherData.hourly;
  const selectedDate = daySelect.value;

  const container = document.getElementById("hourly-forecast");
  const unit = unitSelect.value === "celsius" ? "°C" : "°F";

  container.innerHTML = "";

  const selectedHours = hourly.time
    .map((time, index) => ({ time, index }))
    .filter(item => item.time.startsWith(selectedDate));

  selectedHours.forEach(item => {
    const index = item.index;

    const hour = new Date(item.time)
      .toLocaleTimeString("en-US", {
        hour: "numeric",
        hour12: true
      });

    const [description, icon] =
      getWeatherInfo(hourly.weather_code[index]);

    const card = document.createElement("div");
    card.className = "hour-card";

    const timeText = document.createElement("p");
    timeText.textContent = hour;

    const weatherIcon = document.createElement("div");
    weatherIcon.className = "hour-icon";
    weatherIcon.textContent = icon;
    weatherIcon.title = description;

    const temperature = document.createElement("strong");
    temperature.textContent =
      `${Math.round(hourly.temperature_2m[index])}${unit}`;

    card.append(timeText, weatherIcon, temperature);
    container.appendChild(card);
  });
}

// Search form event
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();

  if (city) {
    searchCity(city);
  }
});

// Change temperature units
unitSelect.addEventListener("change", () => {
  getWeather();
});

// Change selected forecast day
daySelect.addEventListener("change", () => {
  displayHourlyForecast();
});

// Load default city when the website opens
searchCity("Chennai");
