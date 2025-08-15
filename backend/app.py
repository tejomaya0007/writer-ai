from flask import Flask, request, jsonify, send_file, session, make_response
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import ollama
from docx import Document
from reportlab.pdfgen import canvas
from gtts import gTTS
from PIL import Image
import os
import json
import uuid
import logging
import base64
import tempfile
import io
import random
import requests
import time
from datetime import datetime, timezone
from dateutil import tz
from typing import Dict, List, Optional, Any, Union

# Configure logging
log_format = '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
logging.basicConfig(
    level=logging.INFO,
    format=log_format,
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('app.log')
    ]
)
logger = logging.getLogger(__name__)

# Initialize Ollama client
try:
    # Test Ollama connection
    response = requests.get('http://localhost:11434/api/tags')
    if response.status_code == 200:
        logger.info("Successfully connected to Ollama API")
    else:
        logger.warning(f"Ollama API returned status code {response.status_code}")
except requests.exceptions.RequestException as e:
    logger.error(f"Failed to connect to Ollama API: {e}")
    logger.error("Please make sure Ollama is running at http://localhost:11434")
    # Don't exit, as the user might start Ollama later

# Import models
from models import db, User, Chat, Message

# Load environment variables
load_dotenv()

# Logger is now configured at the top of the file

# Initialize Flask app
app = Flask(__name__)
CORS(app, supports_credentials=True)

# Configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-key-please-change')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///writer_ai.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload

# Initialize extensions
db.init_app(app)

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Ollama configuration
OLLAMA_MODEL = "llama3"  # Using the model we downloaded
OLLAMA_BASE_URL = "http://localhost:11434"  # Default Ollama server URL

# Constants
GENRES = [
    'Action', 'Adventure', 'Comedy', 'Crime', 'Drama', 'Fantasy', 'Historical',
    'Horror', 'Mystery', 'Romance', 'Science Fiction', 'Thriller', 'Western'
]

FORMATS = {
    'novel': ['chapter', 'outline', 'synopsis'],
    'screenplay': ['scene', 'treatment', 'beat_sheet'],
    'short_story': ['flash', 'short', 'novelette'],
    'poem': ['haiku', 'sonnet', 'free_verse']
}

DEFAULT_LIMITS = {
    'short_story': {
        'flash': 1000,      # Flash fiction (under 1,000 words)
        'short': 7500,      # Short story (1,000-7,500 words)
        'novelette': 17500  # Novelette (7,500-17,500 words)
    },
    'novel': {
        'chapter': 2000,    # Average chapter length
        'outline': 1000,   # Novel outline
        'synopsis': 500    # Short synopsis
    },
    'screenplay': {
        'scene': 1,        # Pages (1 page = ~1 minute of screen time)
        'treatment': 5,    # 5-10 pages
        'beat_sheet': 2    # 1-2 pages
    },
    'poem': {
        'haiku': 17,       # 3 lines (5-7-5 syllables)
        'sonnet': 140,     # 14 lines, 10 syllables each
        'free_verse': 100  # Approx. 20-100 words
    }
}

def get_default_word_limit(work_type: str, format_type: str) -> int:
    """Get default word limit based on work type and format"""
    return DEFAULT_LIMITS.get(work_type, {}).get(format_type, 1000)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in {'png', 'jpg', 'jpeg', 'pdf', 'docx', 'txt'}

def analyze_image(image_data):
    """Analyze image using local LLaVA model via Ollama"""
    try:
        # Save the image to a temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
            if isinstance(image_data, str):
                # Handle base64 string
                if 'base64,' in image_data:
                    image_data = image_data.split('base64,')[1]
                image_binary = base64.b64decode(image_data)
                temp_file.write(image_binary)
            else:
                # Handle file upload
                image_binary = image_data.read()
                temp_file.write(image_binary)
            temp_file_path = temp_file.name
        
        # Convert image to base64 for Ollama
        with open(temp_file_path, "rb") as image_file:
            base64_image = base64.b64encode(image_file.read()).decode('utf-8')
        
        # Call LLaVA model through Ollama
        response = ollama.chat(
            model='llava',
            messages=[
                {
                    'role': 'user',
                    'content': 'Describe this image in detail.',
                    'images': [base64_image]
                }
            ],
            options={
                'num_predict': 500,
                'temperature': 0.1
            }
        )
        
        # Clean up the temporary file
        try:
            os.unlink(temp_file_path)
        except:
            pass
            
        return response['message']['content']
        
    except Exception as e:
        logger.error(f"Error analyzing image: {str(e)}")
        return None

def generate_response(messages, work_type="novel", format_type="chapter", genre=None, word_limit=None):
    """Generate response using Ollama's local LLM"""
    try:
        logger.info(f"Starting response generation - Work type: {work_type}, Format: {format_type}, Genre: {genre}")
        
        # Validate input
        if not messages or not isinstance(messages, list):
            raise ValueError("Invalid messages format. Expected a list of message dictionaries.")
            
        # Default system prompt
        system_prompt = f"""You are a creative writing assistant. Generate {work_type} content in {format_type} format."""
        
        if genre and genre.lower() != 'any':
            system_prompt += f"\n- Genre: {genre}"
            
        # Add system message if not already present
        if not messages or messages[0].get('role') != 'system':
            messages.insert(0, {"role": "system", "content": system_prompt})
        
        logger.debug(f"Sending to LLM - Messages: {json.dumps(messages, indent=2)}")
        
        try:
            # Call the local LLM using Ollama
            response = ollama.chat(
                model="llama3",
                messages=messages,
                options={
                    'temperature': 0.7,
                    'top_p': 0.9,
                    'max_tokens': 2048
                }
            )
            
            if not response or 'message' not in response or 'content' not in response['message']:
                raise ValueError("Invalid response format from LLM")
            
            content = response['message']['content'].strip()
            
            # Add some basic formatting if needed
            if not content:
                content = "I'm sorry, I couldn't generate a response. Please try again."
            
            logger.info(f"Successfully generated response with {len(content)} characters")
            
            return {
                'content': content,
                'model': 'llama3',
                'generation_time': response.get('generation_time', 0)
            }
            
        except Exception as e:
            error_msg = f"Error in generate_response: {str(e)}"
            logger.error(error_msg, exc_info=True)
            return {
                "content": "I'm sorry, I encountered an error while processing your request.",
                "error": str(e),
                "generation_time": 0
            }
            
    except requests.exceptions.Timeout:
        error_msg = "Error: The request timed out. Please try a shorter prompt."
        logger.error(error_msg)
        return {
            "content": error_msg,
            "error": "request_timeout"
        }
        
    except Exception as e:
        error_msg = f"Error generating response: {str(e)}"
        logger.error(error_msg, exc_info=True)
        return {"content": error_msg}

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint to verify the server is running"""
    try:
        # Test database connection
        db.engine.connect()
        db_status = 'connected'
    except Exception as e:
        db_status = f'error: {str(e)}'
        
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'database': db_status
    }), 200

# Image analysis endpoint
@app.route('/api/analyze-image', methods=['POST'])
def analyze_image_endpoint():
    """Handle image upload and analysis"""
    try:
        if 'image' not in request.files:
            return jsonify({"error": "No image provided"}), 400
            
        file = request.files['image']
        if file.filename == '':
            return jsonify({"error": "No selected file"}), 400
            
        # Analyze the image
        description = analyze_image(file)
        if not description:
            return jsonify({"error": "Failed to analyze image"}), 500
            
        return jsonify({
            "description": description,
            "success": True
        })
        
    except Exception as e:
        logger.error(f"Error in analyze-image endpoint: {str(e)}")
        return jsonify({"error": str(e)}), 500

# Routes
@app.route('/api/chat', methods=['POST'])
def chat():
    """Handle chat messages and maintain conversation context"""
    try:
        # Handle both JSON and FormData
        if request.is_json:
            data = request.get_json()
        else:
            data = request.form.to_dict()
            # Handle file upload if present
            if 'file' in request.files:
                file = request.files['file']
                if file.filename != '':
                    # Process the file (save, analyze, etc.)
                    filename = secure_filename(file.filename)
                    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                    file.save(filepath)
                    # Add file info to data
                    data['file_info'] = {
                        'filename': filename,
                        'filepath': filepath,
                        'content_type': file.content_type
                    }
                    
        if not data:
            logger.error("No JSON data received")
            return jsonify({"error": "No data provided"}), 400
            
        logger.info(f"Request data: {json.dumps(data, indent=2)}")
        
        message = data.get('message', '').strip()
        if not message:
            logger.error("No message provided")
            return jsonify({"error": "Message is required"}), 400
            
        # Get or create chat
        chat_id = data.get('chat_id')
        work_type = data.get('work_type', 'story')
        format_type = data.get('format_type', 'short')
        genre = data.get('genre')
        word_limit = data.get('word_limit')
        user_id = data.get('user_id')  # Get user_id from request or use default
        
        if not message:
            return jsonify({"error": "Message is required"}), 400
            
        # Get or create chat
        if not chat_id:
            chat = Chat(
                id=str(uuid.uuid4()),
                user_id=user_id or 1,  # Default user for demo
                title=message[:100],
                created_at=datetime.now(),
                updated_at=datetime.now()
            )
            db.session.add(chat)
            db.session.commit()
            chat_id = chat.id
        else:
            chat = Chat.query.get(chat_id)
            if not chat:
                return jsonify({"error": "Chat not found"}), 404
        
        # Get previous messages for context
        messages = Message.query.filter_by(chat_id=chat_id).order_by(Message.created_at).all()
        message_history = [{"role": msg.role, "content": msg.content} for msg in messages]
        
        # Add user message to history
        user_message = Message(
            chat_id=chat_id,
            role="user",
            content=message,
            created_at=datetime.now(tz=tz.tzutc())
        )
        db.session.add(user_message)
        
        # Generate response
        try:
            logger.info(f"Starting generation for chat {chat_id}")
            logger.info(f"Messages: {messages}")
            logger.info(f"Work type: {work_type}, Format: {format_type}, Genre: {genre}")
            
            # Prepare messages for generation
            user_message = {'role': 'user', 'content': message}
            all_messages = messages + [user_message]
            
            logger.info("Calling generate_response...")
            
            # Call the optimized generate_response function
            response = generate_response(
                messages=all_messages,
                work_type=work_type,
                format_type=format_type,
                genre=genre,
                word_limit=word_limit
            )
            
            if not response or 'content' not in response:
                raise ValueError("Invalid response from generate_response")
                
            response_text = response.get('content', 'No content generated')
            logger.info(f"Generated response with {len(response_text)} characters")
                
        except Exception as e:
            error_msg = f"Error generating response: {str(e)}"
            logger.error(error_msg, exc_info=True)
            response_text = f"I'm sorry, I encountered an error: {error_msg}"
            
            # Log the full traceback for debugging
            import traceback
            logger.error(f"Full traceback: {traceback.format_exc()}")
        
        try:
            # Save assistant's response
            assistant_message = Message(
                id=str(uuid.uuid4()),
                chat_id=chat_id,
                role='assistant',
                content=response_text,
                created_at=datetime.now(timezone.utc).replace(tzinfo=None)
            )
            db.session.add(assistant_message)
            
            # Update chat's updated_at timestamp
            chat.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)
            
            db.session.commit()
            
            return jsonify({
                'story': response_text,  # Changed from 'response' to 'story' to match frontend expectation
                'title': chat.title,
                'generation_time': generation_time if 'generation_time' in locals() else None
            })
            
        except Exception as e:
            db.session.rollback()
            logger.error(f"Error saving assistant message: {str(e)}")
            return jsonify({
                'error': 'Failed to save assistant message',
                'details': str(e)
            }), 500
        
    except Exception as e:
        logger.error(f"Error in chat endpoint: {str(e)}", exc_info=True)
        db.session.rollback()
        return jsonify({"error": "Internal server error", "details": str(e)}), 500

@app.route('/api/chats', methods=['GET'])
def get_chats():
    """Get all chats for a user"""
    try:
        user_id = 1  # In production, get from auth token
        chats = Chat.query.filter_by(user_id=user_id).order_by(Chat.updated_at.desc()).all()
        return jsonify([{
            "id": chat.id,
            "title": chat.title,
            "updated_at": chat.updated_at.isoformat(),
            "last_message": chat.messages[-1].content[:100] if chat.messages else ""
        } for chat in chats])
    except Exception as e:
        logger.error(f"Error getting chats: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/chats/<chat_id>', methods=['GET'])
def get_chat(chat_id):
    """Get a specific chat with its messages"""
    try:
        chat = Chat.query.get(chat_id)
        if not chat:
            return jsonify({"error": "Chat not found"}), 404
            
        return jsonify({
            "id": chat.id,
            "title": chat.title,
            "created_at": chat.created_at.isoformat(),
            "updated_at": chat.updated_at.isoformat(),
            "messages": [{
                "role": msg.role,
                "content": msg.content,
                "created_at": msg.created_at.isoformat()
            } for msg in chat.messages]
        })
    except Exception as e:
        logger.error(f"Error getting chat: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/export', methods=['POST'])
def export_content():
    """Export content in various formats with improved error handling"""
    try:
        # Handle both JSON and form data
        if request.is_json:
            data = request.get_json()
        else:
            data = request.form.to_dict()
            
        content = data.get('content', '')
        export_format = data.get('format', 'txt').lower()
        title = data.get('title', 'export').strip()
        
        logger.info(f"Export request - Format: {export_format}, Title: {title}, Content length: {len(content)}")
        
        # Validate required fields
        if not content:
            logger.error("No content provided for export")
            return jsonify({"error": "No content to export"}), 400
            
        if not export_format:
            logger.error("No export format specified")
            return jsonify({"error": "Export format is required"}), 400
        
        # Process the content based on format
        if export_format == 'txt':
            response = make_response(content)
            response.headers['Content-Type'] = 'text/plain'
            response.headers['Content-Disposition'] = f'attachment; filename="{title}.txt"'
            return response
            
        elif export_format == 'pdf':
            try:
                buffer = io.BytesIO()
                p = canvas.Canvas(buffer)
                text = p.beginText(40, 800)
                
                # Split content into lines and add to PDF
                for line in content.split('\n'):
                    text.textLine(line[:100])  # Limit line length for PDF
                    
                p.drawText(text)
                p.save()
                buffer.seek(0)
                
                response = make_response(buffer.getvalue())
                response.headers['Content-Type'] = 'application/pdf'
                response.headers['Content-Disposition'] = f'attachment; filename="{title}.pdf"'
                return response
                
            except Exception as e:
                logger.error(f"PDF generation error: {str(e)}")
                return jsonify({"error": f"Failed to generate PDF: {str(e)}"}), 500
            
        elif export_format == 'docx':
            try:
                doc = Document()
                # Split content into paragraphs and add to document
                for para in content.split('\n\n'):
                    doc.add_paragraph(para)
                
                buffer = io.BytesIO()
                doc.save(buffer)
                buffer.seek(0)
                
                response = make_response(buffer.getvalue())
                response.headers['Content-Type'] = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                response.headers['Content-Disposition'] = f'attachment; filename="{title}.docx"'
                return response
                
            except Exception as e:
                logger.error(f"DOCX generation error: {str(e)}")
                return jsonify({"error": f"Failed to generate DOCX: {str(e)}"}), 500
            
        elif export_format == 'mp3':
            try:
                # Limit content length for audio generation
                if len(content) > 5000:  # ~10 minutes of audio
                    content = content[:5000] + "... [content truncated]"
                
                with tempfile.NamedTemporaryFile(delete=False, suffix='.mp3') as tmp:
                    tts = gTTS(text=content, lang='en')
                    tts.save(tmp.name)
                    with open(tmp.name, 'rb') as f:
                        response = make_response(f.read())
                        response.headers['Content-Type'] = 'audio/mpeg'
                        response.headers['Content-Disposition'] = f'attachment; filename="{title}.mp3"'
                        return response
            except Exception as e:
                logger.error(f"MP3 generation error: {str(e)}")
                return jsonify({"error": f"Failed to generate MP3: {str(e)}"}), 500
        else:
            logger.error(f"Unsupported export format: {export_format}")
            return jsonify({
                "error": "Unsupported export format. Supported formats: txt, pdf, docx, mp3"
            }), 400
            
    except Exception as e:
        logger.error(f"Unexpected error in export endpoint: {str(e)}")
        return jsonify({"error": "An unexpected error occurred during export"}), 500

# Initialize database
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
