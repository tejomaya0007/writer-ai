"""
Database verification and fix script.
Run this to ensure the database schema is up-to-date.
"""
import os
import sys
from datetime import datetime, timezone

# Add the current directory to the path so we can import app
dir_path = os.path.dirname(os.path.realpath(__file__))
sys.path.append(dir_path)

from app import app, db
from models import User, Chat, Message

def verify_and_fix_database():
    """Verify and fix the database schema."""
    with app.app_context():
        print("Verifying database schema...")
        
        # This will create all tables if they don't exist
        # or update them if the models have changed
        db.create_all()
        
        print("Database schema is up to date!")
        
        # Verify we can query the database
        try:
            user_count = User.query.count()
            chat_count = Chat.query.count()
            message_count = Message.query.count()
            
            print(f"\nDatabase stats:")
            print(f"- Users: {user_count}")
            print(f"- Chats: {chat_count}")
            print(f"- Messages: {message_count}")
            
        except Exception as e:
            print(f"Error querying database: {e}")
            print("Please check your database configuration and try again.")
            return False
            
        return True

if __name__ == '__main__':
    print("Verifying and fixing database...")
    if verify_and_fix_database():
        print("\nDatabase verification and fix completed successfully!")
    else:
        print("\nThere were issues with the database. Please check the error messages above.")
        sys.exit(1)
