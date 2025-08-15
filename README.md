# Writer AI - Multimodal Storytelling Platform

A platform that generates compelling stories from text, images, or document inputs, with options for different genres and output formats.

## Features

- **Multimodal Input**: Accepts text prompts, images, or documents
- **Genre Selection**: Choose from various genres or auto-detect
- **Multiple Output Formats**: Generate stories in different formats (short story, novel, screenplay)
- **Export Options**: Export as PDF, DOCX, or MP3
- **Professional Writing Mode**: Dual-pane interface for real-time editing

## Project Structure

- `/backend` - Flask server for handling requests and AI integration
- `/frontend` - React-based user interface

## Getting Started

### Prerequisites

- Python 3.8+
- Node.js 16+
- npm or yarn

### Installation

1. Clone the repository
2. Set up the backend:
   ```
   cd backend
   pip install -r requirements.txt
   ```
3. Set up the frontend:
   ```
   cd ../frontend
   npm install
   ```

### Running the Application

1. Start the backend server:
   ```
   cd backend
   python app.py
   ```
2. Start the frontend development server:
   ```
   cd ../frontend
   npm start
   ```
3. Open http://localhost:3000 in your browser

## License

This project is licensed under the MIT License.
