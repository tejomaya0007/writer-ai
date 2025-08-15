"""
Database migration script to update the messages table to use UUID strings for IDs.
Run this script once to update your database schema.
"""
import os
import sys
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Add the current directory to the path so we can import app
dir_path = os.path.dirname(os.path.realpath(__file__))
sys.path.append(dir_path)

from app import app, db

def migrate_database():
    """Migrate the database to use UUID strings for message IDs."""
    try:
        with app.app_context():
            logger.info("Starting database migration...")
            
            # Get database URL from config
            db_url = app.config['SQLALCHEMY_DATABASE_URI']
            
            # Only proceed if using SQLite
            if not db_url.startswith('sqlite'):
                logger.error("This migration script only works with SQLite databases.")
                return False
            
            logger.info(f"Connecting to database: {db_url}")
            
            # Connect to the database with a longer timeout
            engine = create_engine(db_url, connect_args={"timeout": 30})
            
            # Enable foreign keys for SQLite
            with engine.begin() as conn:  # Use begin() for transaction
                logger.info("Enabling foreign keys...")
                conn.execute(text('PRAGMA foreign_keys=ON'))
                
                # Check if the messages table exists
                logger.info("Checking for messages table...")
                result = conn.execute(
                    text("SELECT name FROM sqlite_master WHERE type='table' AND name='messages'")
                ).fetchone()
                
                if not result:
                    logger.info("Messages table doesn't exist. Creating it...")
                    db.create_all()
                    logger.info("Database migration completed successfully!")
                    return True
                
                # Check if we need to migrate
                logger.info("Checking current schema...")
                result = conn.execute(text("PRAGMA table_info(messages)"))
                columns = [row[1] for row in result.fetchall()]
                
                if 'id' not in columns:
                    logger.error("No 'id' column found in messages table. This is unexpected.")
                    return False
                
                # Check the current type of the id column
                result = conn.execute(
                    text("SELECT sql FROM sqlite_master WHERE type='table' AND name='messages'")
                )
                
                table_sql = result.scalar()
                if table_sql and 'id INTEGER' in table_sql:
                    logger.info("Updating messages table to use UUID strings for IDs...")
                    
                    # Start transaction
                    logger.info("Creating new messages table...")
                    conn.execute(text("""
                        CREATE TABLE IF NOT EXISTS messages_new (
                            id TEXT PRIMARY KEY,
                            chat_id TEXT NOT NULL,
                            role TEXT NOT NULL,
                            content TEXT NOT NULL,
                            created_at TIMESTAMP,
                            FOREIGN KEY (chat_id) REFERENCES chats (id)
                        )
                    """))
                    
                    # Copy data to the new table
                    logger.info("Copying data to new table...")
                    conn.execute(text("""
                        INSERT INTO messages_new (id, chat_id, role, content, created_at)
                        SELECT id, chat_id, role, content, created_at FROM messages
                    """))
                    
                    # Drop the old table and rename the new one
                    logger.info("Replacing tables...")
                    conn.execute(text("DROP TABLE IF EXISTS messages_old"))
                    conn.execute(text("ALTER TABLE messages RENAME TO messages_old"))
                    conn.execute(text("ALTER TABLE messages_new RENAME TO messages"))
                    
                    # Recreate indexes
                    logger.info("Recreating indexes...")
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_messages_chat_id ON messages (chat_id)"))
                    
                    # Clean up
                    conn.execute(text("DROP TABLE IF EXISTS messages_old"))
                    
                    logger.info("Database migration completed successfully!")
                    return True
                else:
                    logger.info("No migration needed - messages table already uses TEXT for id column.")
                    return True
                    
    except SQLAlchemyError as e:
        logger.error(f"Database error during migration: {str(e)}")
        return False
    except Exception as e:
        logger.error(f"Unexpected error during migration: {str(e)}")
        return False

if __name__ == '__main__':
    try:
        success = migrate_database()
        if success:
            logger.info("Migration completed successfully!")
            sys.exit(0)
        else:
            logger.error("Migration failed. Check the logs for details.")
            sys.exit(1)
    except KeyboardInterrupt:
        logger.info("Migration cancelled by user.")
        sys.exit(1)
    except Exception as e:
        logger.error(f"Fatal error during migration: {str(e)}")
        sys.exit(1)
