
$(document).ready(function() {
    getTransactions(10);
});

function getTransactions(num) {

    console.log('num=', num);
    
    $.ajax({
        url: 'final.class.php',
        method: 'GET',
        data: {
            action: 'getTransaction',
            numrecords: num
        },
        dataType: 'json',
    }).done(function(data) {
        console.log('successful call');

            if (data.status == 0) {
                console.log('Success:', data.result);
                displayTransactions(data.result);
            } else {
                console.error('Error:', data.message);
            }
    }).fail(function(error) {
        console.log("Error: ", error.statusText);
    });
}

function displayTransactions(transactions) {
    var tableBody = $('#table-body');
    tableBody.empty();

    transactions.forEach(function(transaction) {

        var meteoTemp = "N/A";
        var owTemp = "N/A";

        try {
            var meteoData = JSON.parse(transaction.weather1);
            meteoTemp = meteoData.current_weather.temperature + "°F";
        } catch(e) {
            console.log("Error parsing Open-Meteo data:", e);
        }

        try {
            var owData = JSON.parse(transaction.weather2);
            owTemp = owData.main.temp + "°F";
        } catch(e) {
            console.log("Error parsing Open-Weather data:", e);
        }

        var aiSummary = shortenText(transaction.openai1, 50);

        var row = $('<tr>').css('cursor', 'pointer').click(function() {
            window.location.href = 'dashboard.html?logid=' + transaction.logid;
        });

        row.append($('<td>').text(transaction.timestamp));
        row.append($('<td>').text(transaction.request));
        row.append($('<td>').text(meteoTemp));
        row.append($('<td>').text(owTemp));
        row.append($('<td>').text(aiSummary));

        tableBody.append(row);
    });
}

function shortenText(text, maxLength) {
    if (!text) return "N/A";
    if (text.length > maxLength) {
        return text.substr(0, maxLength) + "...";
    }
    return text;
}