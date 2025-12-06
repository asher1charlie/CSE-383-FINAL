<?php 

$DBSTRING = "sqlite:cse383.db";

require_once 'sql.inc';

if (isset($_REQUEST['action'])) {
	$action = $_REQUEST['action'];

	if ($action === 'getTransaction') {
		$numrecords = $_REQUEST['numrecords'];
		echo final_rest::getTransaction($numrecords);
		exit;
	}

	if ($action === 'getGeocode') {
		$zipcode = $_REQUEST['zipcode'];
		echo final_rest::getGeocode($zipcode);
		exit;
	}

	if ($action === 'getMeteo') {
		$lat = $_REQUEST['lat'];
		$lon = $_REQUEST['lon'];
		echo final_rest::getMeteo($lat, $lon);
		exit;
	}

	if ($action === 'getOW') {
		$lat = $_REQUEST['lat'];
		$lon = $_REQUEST['lon'];
		echo final_rest::getOW($lat, $lon);
		exit;
	}
}

class final_rest
{


/**
 * @api  /api/v1/setTemp/
 * @apiName setTemp
 * @apiDescription Add remote temperature measurement
 *
 * @apiParam {string} location
 * @apiParam {String} sensor
 * @apiParam {double} value
 *
 * @apiSuccess {Integer} status
 * @apiSuccess {string} message
 *
 * @apiSuccessExample Success-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":0,
 *              "message": ""
 *     }
 *
 * @apiError Invalid data types
 *
 * @apiErrorExample Error-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":1,
 *              "message":"Error Message"
 *     }
 *
 */
	public static function setTemp ($location, $sensor, $value)

	{
		if (!is_numeric($value)) {
			$retData["status"]=1;
			$retData["message"]="'$value' is not numeric";
		}
		else {
			try {
				EXEC_SQL("insert into temperature (location, sensor, value, date) values (?,?,?,CURRENT_TIMESTAMP)",$location, $sensor, $value);
				$retData["status"]=0;
				$retData["message"]="insert of '$value' for location: '$location' and sensor '$sensor' accepted";
			}
			catch  (Exception $e) {
				$retData["status"]=1;
				$retData["message"]=$e->getMessage();
			}
		}

		return json_encode ($retData);
	}


/**
 * @api  /api/v1/getLevel/
 * @apiName getLevel
 * @apiDescription Return all level data from database
 *
 * @apiSuccess {Integer} status
 * @apiSuccess {string} message
 *
 * @apiSuccessExample Success-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":0,
 *              "message": ""
 *              "result": [
 *                { 
 *                  levelID: 1,
 *                  description: "",
 *                  prompt: ""
 *              ]
 *     }
 *
 * @apiError Invalid data types
 *
 * @apiErrorExample Error-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":1,
 *              "message":"Error Message"
 *     }
 *
 */
  public static function getLevel () {
		try {
			
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode ($retData);
  }

/**
 * @api  /api/v1/addTransaction/
 * @apiName addTransaction
 * @apiDescription Add record to transactionLog
 *
 * @apiParam {string} request
 * @apiParam {string} weather1
 * @apiParam {string} weather2
 * @apiParam {string} openai
 *
 * @apiSuccess {Integer} status
 * @apiSuccess {string} message
 *
 * @apiSuccessExample Success-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":0,
 *              "message": "Transaction entry added for request: '$request'"
 *     }
 *
 * @apiError Invalid data types
 *
 * @apiErrorExample Error-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":1,
 *              "message":"Error Message"
 *     }
 *
 */
  public static function addTransaction ($request, $weather1, $weather2, $openai) {
		try {
			EXEC_SQL("insert into transactions (request, weather1, weather2, openai1) values (?,?,?,?)", $request, $weather1, $weather2, $openai);
			$retData["status"] = 0;
			$retData["message"] = "Transactions entry added for request: '$request'";
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode ($retData);
  }

/**
 * @api  /api/v1/getTransaction/
 * @apiName getTransaction
 * @apiDescription Retrieve Transaction Records
 *
 * @apiParam {String} numRecords
 *
 * @apiSuccess {Integer} status
 * @apiSuccess {string} message
 *
 * @apiSuccessExample Success-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":0,
 *              "message": ""
 *              "result": [
 *                { 
 * 					"logid": 0
 *                  "timeStamp": "YYYY-MM-DD HH:MM:SS",
 *                  "request": "",
 *                  "weather1": "",
 *                  "weather2": "",
 *                  "openai1": "",
 *              ]
 *     }
 *
 * @apiError Invalid data types
 *
 * @apiErrorExample Error-Response:
 *     HTTP/1.1 200 OK
 *     {
 *              "status":1,
 *              "message":"Error Message"
 *     }
 *
 */
  public static function getTransaction ($numrecords) {
		try {
			if (is_numeric($numrecords)) {
				$numrecords = (int)$numrecords;
				$retData["result"] = GET_SQL("SELECT * FROM transactions
												ORDER BY timestamp DESC
												LIMIT " . $numrecords . ";");
			} else {
				$retData["result"] = GET_SQL("SELECT * FROM transactions;");
			}
			$retData["status"] = 0;
			$retData["message"] = "";
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode ($retData);
  }


/**
 * @api /api/v1/getGeocode/
 * @apiName getGeocode
 * @apiDescription Proxy for Open-Meteo Geocoding API
 * 
 * @apiParam {string} zipcode
 * 
 * @apiSuccess {Integer} status
 * @apiSuccess {string} message
 * @apiSuccess {object} result
 */
	public static function getGeocode($zipcode) {
		$retData = array();
		try {
			$url = "https://geocoding-api.open-meteo.com/v1/search?name=" . urlencode($zipcode) . "&count=1&format=json";

			$response = file_get_contents($url);

			if ($response !== false) {
				$data = json_decode($response, true);
				$retData["status"] = 0;
				$retData["message"] = "";
				$retData["result"] = $data;
			} else {
				$retData["status"] = 1;
				$retData["message"] = "Zipcode encode API request failed";
			}
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode($retData);
	}

/**
 * @api /api/v1/getMeteo/
 * @apiname getMeteo
 * @apiDescription Retrieve OpenMeteo Json
 * 
 * @apiParam
 * 
 * @apiSuccess
 * 
 * @apiSuccessExample Success-Response:
 * 		
 */
	public static function getMeteo($lat, $lon) {
		try {
			$url = "https://api.open-meteo.com/v1/forecast?latitude=" . urlencode($lat) . 
				"&longitude=" . urlencode($lon) .
				"&current_weather=true&temperature_unit=fahrenheit&windspeed_unit=mph" . 
				"&hourly=temperature_2m,precipitation_probability,weathercode" . 
				"&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto";
			
			$ch = curl_init();
			curl_setopt_array($ch, [
				CURLOPT_URL				=> $url,
				CURLOPT_RETURNTRANSFER	=> true,
				CURLOPT_FOLLOWLOCATION	=> true,
			]);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			curl_close($ch);

			if ($httpCode == 200) {
				$data = json_decode($response, true);
				$retData["status"] = 0;
				$retData["message"] = "";
				$retData["result"] = $data;
				$retData["url"] = $url;
			} else {
				$retData["status"] = 1;
				$retData["message"] = "Open-Meteo encode API request failed";
				$retData["url"] = $url;
			}
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode($retData);
	}

/**
 * @api /api/v1/getOW/
 */
	public static function getOW($lat, $lon) {
		try {
			$url = "https://api.openweathermap.org/data/2.5/weather?lat=" . urlencode($lat) .
				"&lon=" . urlencode($lon) . "&appid=" . 
				"8fdd631e8acc7b0d359ca33c45827fb0" . 
				"&units=imperial";

			$ch = curl_init();
			curl_setopt_array($ch, [
				CURLOPT_URL				=> $url,
				CURLOPT_RETURNTRANSFER	=> true,
				CURLOPT_FOLLOWLOCATION	=> true,
				CURLOPT_SSL_VERIFYPEER	=> false,
				CURLOPT_TIMEOUT			=> 10,
			]);

			$response = curl_exec($ch);
			$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
			$curlError = curl_error($ch);
			curl_close($ch);

			if ($response !== false && $httpCode == 200) {
				$data = json_decode($response, true);
				$retData["status"] = 0;
				$retData["message"] = "";
				$retData["result"] = $data;
				$retData["url"] = $url;
			} else {
				$retData["status"] = 1;
				$retData["message"] = "Open Weather encode API request failed";
				$retData["url"] = $url;
				$retData["curl_error"] = $curlError;
				$retData["response"] = substr($response, 0, 500);
			}
		} catch (Exception $e) {
			$retData["status"] = 1;
			$retData["message"] = $e->getMessage();
		}
		return json_encode($retData);
	}

/**
 * @api /api/v1/getAI/
 * @apiname getAI
 * @apiDescription Retrieve AI Summary
 * 
 * @apiParam 
 * 
 * @apiSuccess
 * 
 * @apiSuccessExample Success-Response:
 * 		HTTP/1.1 200 OK
 * 		{
 * 			json response
 * 		}
 */


}

