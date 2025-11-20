function getTransactions(num) {

    console.log('num=', num);
    
    $.ajax({
        url: 'final.class.php',
        type: 'GET',
        data: {
            action: 'getTransaction',
            numrecords: num
        },
        dataType: 'json',
        success: function(response) {
            console.log('successful call');

            if (response.status == 0) {
                console.log('Success:', response.result);
                displayTransactions(response.result);
            } else {
                console.error('Error:', response.message);
            }
        },
        error: function(xhr, status, error) {
            console.log('AJAX Error Details:');
            console.log('Status:', status);
            console.log('Error:', error);
            console.log('Response Text:', xhr.responseText);
            console.log('Status Code:', xhr.status);
        }
    });
}

function displayTransactions(transactions) {
    var tableBody = $('#table-body');

    transactions.forEach(function(transaction) {
       var row = '<tr>' + 
            '<td>' + transaction.timestamp + '</td>' +
            '<td>' + transaction.weather1  + '</td>' + 
            '<td>' + transaction.weather2  + '</td>' + 
            '<td>' + transaction.openai1  + '</td>' + 
            '</tr>';
        tableBody.append(row);
    });
}

getTransactions(5);