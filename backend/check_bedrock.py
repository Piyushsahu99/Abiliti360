"""Test direct Nova Lite inference. Requires boto3 and an authenticated AWS session."""
import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

MODEL = "amazon.nova-lite-v1:0"
CONFIG = Config(connect_timeout=3, read_timeout=10, retries={"total_max_attempts": 1})


def check(region):
    api = boto3.client("bedrock", region_name=region, config=CONFIG)
    status = api.get_foundation_model_availability(modelId=MODEL)
    print(region, status["regionAvailability"], status["authorizationStatus"])
    if status["regionAvailability"] != "AVAILABLE" or status["authorizationStatus"] != "AUTHORIZED":
        return False
    runtime = boto3.client("bedrock-runtime", region_name=region, config=CONFIG)
    result = runtime.converse(
        modelId=MODEL,
        messages=[{"role": "user", "content": [{"text": "Reply with just OK"}]}],
        inferenceConfig={"maxTokens": 8, "temperature": 0},
    )
    return result.get("stopReason") == "end_turn" and any(
        item.get("text", "").strip() for item in result["output"]["message"]["content"]
    )


if __name__ == "__main__":
    for region in ("us-west-2", "us-east-2", "us-east-1"):
        try:
            if check(region):
                print("Converse passed. ModelRegion =", region)
                break
        except ClientError as error:
            print(region, error.response["Error"]["Code"],
                  error.response.get("ResponseMetadata", {}).get("RequestId"))
        except BotoCoreError as error:
            print(region, type(error).__name__)
    else:
        raise SystemExit("No successful invocation. Keep hosted summaries disabled.")
