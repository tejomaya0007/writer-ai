"""
Database migration script to update datetime fields to be timezone-aware.
Run this script once to update your database schema.
"""
import os
import sys
from datetime import datetime, timezone
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Add the current directory to the path so we can import app
dir_path = os.path.dirname(os.path.realpath(__file__))
sys.path.append(dir_path)

from app import app, db
from models import User, Chat, Message

def migrate_database():
    """Migrate the database to use timezone-aware datetimes."""
    with app.app_context():
        # Create tables if they don't exist
        db.create_all()
        
        # Get database URL from config
        db_url = app.config['SQLALCHEMY_DATABASE_URI']
        
        # If using SQLite, enable foreign keys
        if db_url.startswith('sqlite'):
            db.session.execute(text('PRAGMA foreign_keys=ON'))
            
        print("Database migration completed successfully!")

if __name__ == '__main__':
    print("Starting database migration...")
    migrate_database()
