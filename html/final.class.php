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

	if ($action === 'addTransaction') {
		$request = $_REQUEST['request'];
		$weather1 = $_REQUEST['weather1'];
		$weather2 = $_REQUEST['weather2'];
		$openai1 = $_REQUEST['openai1'];
		$forecast = $_REQUEST['forecast'];
		echo final_rest::addTransaction($request, $weather1, $weather2, $openai1, $forecast);
		exit;
	}

	if ($action === 'getTransactionById') {
		$logid = $_REQUEST['logid'];
		echo final_rest::getTransactionById($logid);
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
  public static function addTransaction ($request, $weather1, $weather2, $openai1, $forecast) {
		$retData = array();
		try {
			EXEC_SQL("insert into transactions (request, weather1, weather2, openai1, forecast) values (?,?,?,?,?)", $request, $weather1, $weather2, $openai1, $forecast);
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
		$retData = array();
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
 * @api	/api/v1/getTransactionById
 * @apiName getTransactionById
 * @apiDescription Retrieve a single transaction by logid
 * 
 * @apiParam {Integer} logid
 * 
 * @apiSuccess {Integer} status
 * @apiSuccess {String} message
 * @apiSuccess {Object} result
 */
 public static function getTransactionById ($logid) {
		$retData = array();
 
		$result = GET_SQL("SELECT * FROM transactions WHERE logid = $logid");

		try {
			if (count($result) > 0) {
				$retData["result"] = $result[0];
				$retData["status"] = 0;
				$retData["message"] = "";
			} else {
				$retData["status"] = 1;
				$retData["message"] = "No transaction found with logid: $logid";
			}

		} catch (Exception $e) {
			$retData["status"] = 1;
        	$retData["message"] = $e->getMessage();
		}
		return json_encode($retData);
	}
}

