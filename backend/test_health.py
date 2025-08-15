import requests

def test_health_endpoint():
    url = "http://localhost:5000/api/health"
    try:
        response = requests.get(url)
        print(f"Status Code: {response.status_code}")
        print("Response:", response.json())
    except Exception as e:
        print(f"Error making request: {e}")

if __name__ == "__main__":
    test_health_endpoint()
