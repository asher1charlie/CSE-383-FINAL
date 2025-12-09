// const OPENAI_KEY = "";
// const OPENWEATHER_KEY = "";

// $("#zipInput").on("keypress", function(e) {
//         if (e.key === "Enter" || e.which === 13) {
//             e.preventDefault();
//             var zipcode = $(this).val();
//             getLonLat(zipcode);
//         }
// });

// $("#getWeatherButton").on("click", function () {
//         var zipcode = $("#zipInput").val();
//         getLonLat(zipcode);
// }); 

// function getWeather(zipcode) {
//     $.ajax({
//         url: `https://geocoding-api.open-meteo.com/v1/search`,
//         method: "GET",
//         data: {
//             name: zipcode,
//             count: 1,
//             format: "json"
//         }
//     }).done(function (geoData) {
//         if (!geoData.results || geoData.results.length === 0) {
//             $("#zipcode-search").text("No location found for " + zipcode);
//             return;
//         }

//         const place = geoData.results[0];
//         const lat = place.latitude;
//         const lon = place.longitude;
//         const city = place.name;

//         $("#resultCity").text(city);
//         $("#zipcode-search").text("Weather for " + city + " (" + zipcode + ")");


//         $.ajax({
//             url: `https://api.open-meteo.com/v1/forecast`,
//             method: "GET",
//             data: {
//                 latitude: lat,
//                 longitude: lon,
//                 daily: "temperature_2m_max, temperature_2m_min, weathercode",
//                 current_weather: true,
//                 timezone: "auto"
//             }
//         }).done(function (openMeteoData) {
//             $.ajax({
//                 url: `https://api.openweathermap.org/data/3.0/onecall`,
//                 method: "GET",
//                 data: {
//                     lat: lat,
//                     lon: lon,
//                     units: "imperial",
//                     exclude: "minutely,hourly,alerts",
//                     appid: OPENWEATHER_KEY
//                 }
//             }).done(function (openWeatherData) {
//                 renderCurrent(openMeteoData, openWeatherData);
//                 renderCards(openMeteoData, openWeatherData);
//                 renderChart(openMeteoData, openWeatherData);

//                 summaryAI(city, openMeteoData, openWeatherData);

//                 //add rest server loggin here:


//             }).fail(function (error) {
//                 console.log("OpenWeather error: ", error);
//                 $("#zipcode-search").text("Error getting OpenWeather data.");
//             });

//         }).fail(function (error) {
//             console.log("OpenWeather error: ", error);
//             $("#zipcode-search").text("Error getting OpenMeteo data.");
//         });

//     }).fail(function (error) {
//         console.log("Geocoding error: ", error);
//         $("#zipcode-search").text("Error getting location data.");
//     });
// }

// function renderCurrent(data) {
//     const current = data.current_weather;
//     const todayHigh = data.daily.temperature_2m_max[0];
//     const todayLow = data.daily.temperature_2m_min[0];

//     $("#resultTemp1").text(current.temperature);
//     $("#resultWeather1").text("Now");

//     $("#resultTemp2").text(todayHigh + " / " + todayLow);
//     $("#resultWeather2")
// }