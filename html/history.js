
$(document).ready(function() {
    getTransactions(5);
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

    transactions.forEach(function(transaction) {
       var row = '<tr onclick="window.location.href=\'dashboard.html\'">' + 
            '<td>' + transaction.timestamp + '</td>' +
            '<td>' + transaction.weather1  + '</td>' + 
            '<td>' + transaction.weather2  + '</td>' + 
            '<td>' + transaction.openai1  + '</td>' + 
            '</tr>';
        tableBody.append(row);
    });
}