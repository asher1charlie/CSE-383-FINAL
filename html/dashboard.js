
var fromHistory = false;
var globalZip;
var jsonDataMeteo;
var jsonDataOpenWeather;
var jsonDataOpenWeatherForecast;

var omDataRetrieved = false;
var owDataRetrieved = false;
var owForecastRetrieved = false;

var omTemps24 = [];
var omLabels24 = [];
var owFeelsLike24 = [];

var OPENAI_KEY = ``;

$(document).ready(function() {

    console.log("Document ready");

    const urlParams = new URLSearchParams(window.location.search);
    const logid = urlParams.get('logid');

    if (logid) {
        console.log("Loading transaction from history logid:", logid);
        loadTransactionFromHistory(logid);
        fromHistory = true;
    }

    $("#zipInput").on("keypress", function(e) {
        if (e.key === "Enter" || e.which === 13) {
            e.preventDefault();
            var zipcode = $(this).val();
            getLonLat(zipcode);
        }
    });
    $("#getWeatherButton").on("click", function () {
        var zipcode = $("#zipInput").val();
        getLonLat(zipcode);
    });
});

function loadTransactionFromHistory(logid) {
    $.ajax({
        url: 'final.class.php',
        method: 'GET',
        dataType: 'json',
        data: {
            action: 'getTransactionById',
            logid: logid
        }
    }).done(function(data) {
        if (data.status === 0) {
            console.log("Transaction loaded: ", data.result);

            jsonDataMeteo = JSON.parse(data.result.weather1);
            jsonDataOpenWeather = JSON.parse(data.result.weather2);
            jsonDataOpenWeatherForecast = JSON.parse(data.result.forecast);

            $("#zipInput").val(data.result.request);

            $("#results").addClass("show");

            loadHistoryDashboard(jsonDataMeteo, jsonDataOpenWeather, data.result.openai1, jsonDataOpenWeatherForecast);

        } else {
            console.log("Error loading transaction:", data.message);
        }
    }).fail(function(error) {
        console.error("Error:", error);
    })
}

function loadHistoryDashboard(meteoData, owData, aiSummary, forecast) {

    omDataRetrieved = true;
    owDataRetrieved = true;
    owForecastRetrieved = true;
    
    $("#resultCity").text(owData.name);

    getWeather1JSON(meteoData);

    getWeather2JSON(owData);

    getWeatherForecast2JSON(forecast);

    $("#resultSummary").html(aiSummary);
}

function getLonLat(zipcode) {

    omDataRetrieved = false;
    owDataRetrieved = false;
    fromHistory = false;
    owForecastRetrieved = false;

    $.ajax({
        url: 'https://geocoding-api.open-meteo.com/v1/search',
        method: "GET",
        dataType: "json",
        data: {
            name: zipcode,
            count: 1,
            format: 'json'
        }
    }).done(function(data) {
        console.log("Geocode response: ", data);

        if (data.results && data.results.length > 0) {
            globalZip = zipcode;
            var lat = data.results[0].latitude;
            var lon = data.results[0].longitude;
            var city = data.results[0].name;

            console.log("Geocode response: lat=", lat, " lon=", lon, " city=", city);

            console.log("Geocode encoded response: lat=", lat, " lon=", lon, " city=" , city);
            $("#resultCity").text(city);

            $("#results").addClass("show");

            $("#zipcode-search").html("");

            getWeather1(lat, lon);
            getWeather2(lat, lon);
            getWeatherForecast2(lat, lon);

        } else {
            console.log("No result from given zipcode: ", zipcode);
            $("#zipcode-search").html("Invalid Zipcode: " + zipcode);
        }

    }).fail(function(error) {
        console.log("Error getting zipcode: ", error.statusText);
    });
}

function getWeather1(lat, lon) {
    return $.ajax({
        url: 'https://api.open-meteo.com/v1/forecast',
        method: "GET",
        dataType: "json",
        data: {
            latitude: lat,
            longitude: lon,
            current_weather: true,
            temperature_unit: 'fahrenheit',
            windspeed_unit: 'mph',
            hourly: 'temperature_2m,precipitation_probability,weathercode',
            daily: 'temperature_2m_max,temperature_2m_min,weathercode',
            timezone: 'auto'
        }
    }).done(function(data) {
        jsonDataMeteo = data;
        omDataRetrieved = true;
        console.log("Open Meteo Response: ", jsonDataMeteo);
        getWeather1JSON(jsonDataMeteo);
    }).fail(function(error) {
        console.log("Error calling Open Meteo API: ", error.statusText);
    });
}

function getWeather1JSON(jsonResponse) {
    $("#resultTemp1").text(jsonResponse.current_weather.temperature + "°F");
    $("#resultWeather1").text(omWeatherCode(jsonResponse.current_weather.weathercode)[0]);

    // Find current time
    let currentTime = new Date(jsonResponse.current_weather.time);
    let currentHourIndex = 0;

    // Find index of hour closest to current time
    for (let i = 0; i< jsonResponse.hourly.time.length; i++) {
        let hourTime = new Date(jsonResponse.hourly.time[i]);
        if (hourTime >= currentTime) {
            currentHourIndex = i;
            break;
        }
    }

    // only get the part of the array that's the period of 24 hours from current time
    omTemps24 = jsonResponse.hourly.temperature_2m.slice(currentHourIndex, currentHourIndex + 24);
    let times = jsonResponse.hourly.time.slice(currentHourIndex, currentHourIndex + 24);

    // encode Military time to regular
    omLabels24 = times.map(time => {
        let date = new Date(time);
        let hour = date.getHours();
        let ampm = hour >= 12 ? 'PM' : 'AM';
        let displayHour = hour % 12 || 12;
        return displayHour + ampm;
    });

    // The next 6 days of the week from current day
    const currentdate = new Date();

    for (let i = 1; i < 7; i++) {
        let nextday = new Date(currentdate);
        nextday.setDate(currentdate.getDate() + i);
        $("#forecast-date" + i).text(dayOfTheWeek(nextday.getDay()));

        let weatherCode = omWeatherCode(jsonResponse.daily.weathercode[i]);
        $("#forecast-weather-d" + i).text(weatherCode[0]);
        $("#icon-d" + i).html(weatherCode[1]);
        $("#icon-d" + i).append(
            '<h6>H: ' + jsonResponse.daily.temperature_2m_max[i] +
            ' L: ' + jsonResponse.daily.temperature_2m_min[i] + '</h6>'
        );
    }
    tryChart();
    trySummary();
    avgTemp();
}

function dayOfTheWeek(num) {
    switch (num) {
        case 0:
            return "Sun";
        case 1:
            return "Mon";
        case 2:
            return "Tue";
        case 3:
            return "Wed";
        case 4:
            return "Thu";
        case 5:
            return "Fri";
        case 6:
            return "Sat";
        default:
            return "Error getting day of the week";
    }
}

function omWeatherCode(weatherCode) {
    switch (weatherCode) {
        case 0:
            return ["Clear Sky", '<i class="fa-solid fa-sun" id="weather-icon"></i>'];
        case 1:
            return ["Mainly Clear", '<i class="fa-solid fa-sun" id="weather-icon"></i>'];
        case 2:
            return ["Partly Cloudy", '<i class="fa-solid fa-cloud-sun" id="weather-icon"></i>'];
        case 3:
            return ["Overcast", '<i class="fa-solid fa-cloud" id="weather-icon"></i>'];
        case 45:
            return ["Fog", '<i class="fa-solid fa-smog" id="weather-icon"></i>'];
        case 48:
            return ["Depositing Fog", '<i class="fa-solid fa-smog" id="weather-icon"></i>'];
        case 51:
            return ["Light Drizzle", '<i class="fa-solid fa-cloud-sun-rain" id="weather-icon"></i>'];
        case 53:
            return ["Moderate Drizzle", '<i class="fa-solid fa-cloud-sun-rain" id="weather-icon"></i>'];
        case 55:
            return ["Dense Drizzle", '<i class="fa-solid fa-cloud-rain" id="weather-icon"></i>'];
        case 56:
            return ["Light Freezing Drizzle", '<i class="fa-solid fa-cloud-rain" id="weather-icon"></i>'];
        case 57:
            return ["Dense Freezing Drizzle", '<i class="fa-solid fa-cloud-rain" id="weather-icon"></i>'];
        case 61:
            return ["Slight Rain" , '<i class="fa-solid fa-cloud-rain" id="weather-icon"></i>'];
        case 63:
            return ["Moderate Rain", '<i class="fa-solid fa-cloud-rain" id="weather-icon"></i>'];
        case 65:
            return ["Heavy Rain", '<i class="fa-solid fa-cloud-showers-heavy" id="weather-icon"></i>'];
        case 66:
            return ["Light Freezing Rain", '<i class="fa-solid fa-cloud-showers-heavy" id="weather-icon"></i>'];
        case 67:
            return ["Heavy Freezing Rain", '<i class="fa-solid fa-cloud-showers-heavy" id="weather-icon"></i>'];
        case 80:
            return ["Slight Rain Showers", '<i class="fa-solid fa-cloud-showers-water" id="weather-icon"></i>'];
        case 81:
            return ["Moderate Rain Showers", '<i class="fa-solid fa-cloud-showers-water" id="weather-icon"></i>'];
        case 82:
            return ["Heavy Rain Showers", '<i class="fa-solid fa-cloud-showers-water" id="weather-icon"></i>'];
        case 71:
            return ["Light Snow", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 73:
            return ["Moderate Snow", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 75:
            return ["Heavy Snow", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 77:
            return ["Snow Grains", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 85:
            return ["Slight Snow Showers", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 86:
            return ["Heavy Snow Showers", '<i class="fa-regular fa-snowflake" id="weather-icon"></i>'];
        case 95:
            return ["Thunderstorms" ,'<i class="fa-solid fa-cloud-bolt" id="weather-icon"></i>'];
        case 96:
            return ["Thunderstorms with Hail", '<i class="fa-solid fa-cloud-bolt" id="weather-icon"></i>'];
        case 99:
            return ["Thunderstorms with Hail", '<i class="fa-solid fa-cloud-bolt" id="weather-icon"></i>'];
        default:
            return ["unknown code: (" + weatherCode + ")", "error"];
    }
}

function getWeather2(lat, lon) {
    $.ajax({
        url: 'https://api.openweathermap.org/data/2.5/weather',
        method: "GET",
        dataType: "json",
        data: {
            lat: lat,
            lon: lon,
            appid: '8fdd631e8acc7b0d359ca33c45827fb0',
            units: 'imperial'
        }
    }).done(function(data) {
        jsonDataOpenWeather = data;
        owDataRetrieved = true;
        console.log("Open Weather Response: ", jsonDataOpenWeather);
        getWeather2JSON(jsonDataOpenWeather);
    }).fail(function(error) {
        console.log("Error: ", error.statusText);
    });
}

function getWeather2JSON(jsonResponse) {
    $("#resultTemp2").text(jsonResponse.main.temp + "°F");
    $("#resultWeather2").text(jsonResponse.weather[0].description);
    tryChart();
    trySummary();
    avgTemp();
}

function getWeatherForecast2(lat, lon) {
    $.ajax({
        url: 'https://api.openweathermap.org/data/2.5/forecast',
        method: "GET",
        dataType: "json",
        data: {
            lat: lat,
            lon: lon,
            appid: '8fdd631e8acc7b0d359ca33c45827fb0',
            units: 'imperial',
            cnt: 8
        }
    }).done(function(data) {
        jsonDataOpenWeatherForecast = data;
        owForecastRetrieved = true;
        console.log("Open Weather Forecast Response: ", jsonDataOpenWeatherForecast);
        getWeatherForecast2JSON(jsonDataOpenWeatherForecast);
    }).fail(function(error) {
        console.log("Error: ", error.statusText);
    });
}

function getWeatherForecast2JSON(json) {
    const feels3h = json.list.map(item => item.main.feels_like);
    const feels24h = [];

    for (let i = 0; i < feels3h.length; i++) {
        for (let j = 0; j < 3; j++) {
            feels24h.push(feels3h[i]);
        }
    }

    owFeelsLike24 = feels24h;
    owForecastRetrieved = true;
    tryChart();
}

function getSummary(jsonDataMeteo, jsonDataOpenWeather) {
    $("#resultSummary").text("Generating AI Response...");
    console.log("Getting AI summary...");

    const prompt = `
        You are a friendly, concise weather expert generating a short summary (max 300 characters).

        Your task:
        1. Use ONLY the real data provided below.
        2. Focus on current conditions, today, and this week's trend.
        3. The tone should vary naturally each time. No repeated phrases.
        4. Use both API sources:
            - Compare current temperatures (OpenMeteo vs OpenWeather).
            - Incorporate "feels like" when relevant.
        5. Interpret the time of day:
            - If morning: mention warming or cooling (based on the data) later.
            - If afternoon: mention cooling (based on the data) tonight.
            - If night: mention tomorrow's expected movement (based on the data).
        6. Interpret weekly highs & lows to describe the bigger trend:
            - warming trend? cooling? mixed? stable? extreme weather?
        7. Do NOT repeat the example wording. Write unique phrasing each time.
        8. Output structured HTML with <strong> labels exactly as shown. Do not add any additional code blocks, back ticks, or parentheses.
        9. Round the data numbers to whole numbers for easy reading and user understanding, be sure to use proper spacing around numbers and punctuation especially spaces after commas.

        Temperature Guidelines (for variation, not strict rules):
            - < 32°F → freezing / very cold
            - 33-45°F → cold / chilly
            - 46-60°F → cool / mild
            - 61-75°F → warm
            - > 75°F → hot

        Now generate:

        <strong>Right now:</strong> Describe current conditions using both APIs' temperatures, feels-like, and descriptions.<br>
        <strong>Today:</strong> Describe expected temperature movement based on today's min/max and current time.<br>
        <strong>Looking Ahead:</strong> Describe the weekly trend based on the 7-day highs and lows.<br>

        DATA:
        OpenMeteo:
        - Current Temp: ${jsonDataMeteo.current_weather.temperature}
        - Weather Code: ${jsonDataMeteo.current_weather.weathercode}
        - Daily Highs: ${jsonDataMeteo.daily.temperature_2m_max.slice(0,7)}
        - Daily Lows: ${jsonDataMeteo.daily.temperature_2m_min.slice(0,7)}

        OpenWeather:
        - Current Temp: ${jsonDataOpenWeather.main.temp}
        - Current Feels Like + 3 hours in the future feels like and +6 hours in the future feels like: ${jsonDataOpenWeatherForecast.list.slice(0, 3).map(item => item.main.feels_like)}
        - Description: ${jsonDataOpenWeather.weather[0].description}

        Additional Data: Use this time data to make your comments on Today:
            - If it is beginning of day (12pm - 12am) comment on the afternoon weather conditions and what is to come for the day
            - If it is middle of day (12am - 4pm) comment on the nighttime conditions
            - If it is end of day (4pm - 12pm) comment on how the day was, (it was a hot one or it was a chilly one today etc. based on the temperature guidelines)
        - Current Time Starting at present: ${omLabels24}

        Return only the summary HTML. No explanation.
        `;

    $.ajax({
        url: "https://api.openai.com/v1/chat/completions",
        method: "POST",
        contentType: "application/json",
        headers: {
            "Authorization": "Bearer " + OPENAI_KEY
        },
        data: JSON.stringify({
            model: "gpt-4o-mini-2024-07-18",
            messages: [
                { role: "system", content: "You are a concise, friendly weather assistant."},
                { role: "user", content: prompt }
            ],
        })
    }).done(function(response) {
        console.log("OpenAI summary response: ", response);
        const summaryText = response.choices[0].message.content.trim();
        console.log("SummaryText: ", summaryText);
        $("#resultSummary").html(summaryText);

        logHistory(jsonDataMeteo, jsonDataOpenWeather, jsonDataOpenWeatherForecast, summaryText, globalZip);

    }).fail(function(jqXHR, error) {
        console.log("Error calling OpenAI: ", error.statusText);
        console.log("Response: ", jqXHR.responseText);
        $("#resultSummary").text("Summary failed to generate.")
    });
}

function tryChart() {
    if (!omDataRetrieved || !owForecastRetrieved) {
        return;
    }
    if (!omTemps24.length || !owFeelsLike24.length) {
        return;
    }

    const real = omTemps24.slice(0, omTemps24.length);
    const labels = omLabels24.slice(0, omLabels24.length);
    const feels = owFeelsLike24.slice(0, owFeelsLike24.length);


    makeChart(real, labels, feels);
}

function trySummary() {
    if (owDataRetrieved && omDataRetrieved && jsonDataMeteo &&
        jsonDataOpenWeather && !fromHistory) {
            getSummary(jsonDataMeteo, jsonDataOpenWeather);
    }
}

function makeChart(tempArray, labelArray, feelsArray) {
    const ctx = $('#weatherChart').get(0);

    if (window.myChart) {
        window.myChart.destroy();
    }

    const datasets = [
        {
            label: 'Actual Temp (Open-Meteo)',
            data: tempArray,
            backgroundColor: 'rgba(168, 201, 87, 0.42)',
            borderColor: '#c1f72aff',
            borderWidth: 2,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 4,
            order: 1
        },
        {
            label: 'Feels Like (OpenWeather)',
            data: feelsArray,
            borderColor: '#ff0000ff',
            borderWidth: 2,
            fill: false,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 4,
            order: 2
        }
    ];

    window.myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labelArray,
            datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom'
                },
                tooltip: {
                    enabled: true,
                    mode: 'index',
                    intersect: false,
                    callbacks: {
                        label: function(context) {
                            const v = Math.round(context.parsed.y);
                            return `${context.dataset.label}: ${v}°F`;
                        },
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Temperature (°F)',
                        color: '#000000'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: 'Time (Hour)',
                        color: '#000000'
                    }
                }
            },
        }
    });
}

function logHistory(meteoData, owData, owData2, aiSummary, zipcode) {
    $.ajax({
        url: "final.class.php",
        method: "POST",
        dataType: "json",
        data: {
            action: 'addTransaction',
            request: zipcode,
            weather1: JSON.stringify(meteoData),
            weather2: JSON.stringify(owData),
            openai1: aiSummary,
            forecast: JSON.stringify(owData2)
        }
    }).done(function(response) {
        console.log("Added to history log: ", response);
        if (response.status === 0) {
            console.log("Successful history logging");
        } else {
            console.log("History logging failed: ", response.message);
        }
    }).fail(function(jqXHR) {
        console.log("Response Text:", jqXHR.responseText);
    })
}

function avgTemp() {
    if (!jsonDataMeteo || !jsonDataOpenWeather) {
        return;
    }

    const temp1 = jsonDataMeteo.current_weather.temperature;
    const temp2 = jsonDataOpenWeather.main.temp;

    const avg = ((temp1 + temp2) / 2).toFixed(0);

    $("#resultAvgTemp").text(avg + "°F");
}