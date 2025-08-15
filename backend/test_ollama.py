import requests
import json

# Test Ollama API directly
try:
    # Test if Ollama is running
    response = requests.get('http://localhost:11434/api/tags')
    print("Ollama API Status:", response.status_code)
    print("Available models:", [model['name'] for model in response.json().get('models', [])])
    
    # Test chat completion
    chat_data = {
        "model": "llama3",
        "messages": [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": "Hello, how are you?"}
        ]
    }
    
    response = requests.post('http://localhost:11434/api/chat', 
                           json=chat_data)
    
    print("\nChat Test Response:")
    print(json.dumps(response.json(), indent=2))
    
except Exception as e:
    print(f"Error testing Ollama: {str(e)}")
    print("Make sure Ollama is running at http://localhost:11434")
