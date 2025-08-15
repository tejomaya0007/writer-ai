import requests
import json

def test_generate_endpoint():
    url = 'http://127.0.0.1:5000/api/generate'
    headers = {'Content-Type': 'application/json'}
    data = {
        'prompt': 'A short story about a dragon',
        'genre': 'fantasy',
        'format': 'short_story'
    }
    
    try:
        print("Sending request to:", url)
        print("Request data:", json.dumps(data, indent=2))
        
        response = requests.post(url, json=data, headers=headers, timeout=10)
        
        print("\nResponse Status Code:", response.status_code)
        print("Response Headers:", dict(response.headers))
        print("Response Content:", response.text)
        
        if response.status_code == 200:
            print("\nSuccess! Response JSON:")
            print(json.dumps(response.json(), indent=2))
        else:
            print("\nError response:")
            try:
                print(json.dumps(response.json(), indent=2))
            except:
                print("Could not parse response as JSON")
    
    except requests.exceptions.RequestException as e:
        print("\nRequest failed:", str(e))
        print("Error type:", type(e).__name__)
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_generate_endpoint()
