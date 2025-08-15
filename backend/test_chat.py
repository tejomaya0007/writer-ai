import requests
import json

def test_chat_endpoint():
    url = "http://localhost:5000/api/chat"
    headers = {"Content-Type": "application/json"}
    data = {
        "message": "Hello, this is a test message",
        "work_type": "story",
        "format_type": "short"
    }
    
    try:
        response = requests.post(url, headers=headers, json=data)
        print(f"Status Code: {response.status_code}")
        print("Response:", json.dumps(response.json(), indent=2))
    except Exception as e:
        print(f"Error making request: {e}")

if __name__ == "__main__":
    test_chat_endpoint()
