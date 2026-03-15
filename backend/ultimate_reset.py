import models
from database import engine, Base
import seed_db
from sqlalchemy import text

def ultimate_reset():
    print("Starting ULTIMATE reset...")
    
    # Force loading of models
    import models
    
    # Check if the engine is SQLite or Postgres
    is_sqlite = engine.url.drivername == "sqlite"
    
    with engine.connect() as conn:
        print(f"Connection established to {engine.url.drivername}")
        
        if is_sqlite:
            print("SQLite detected. Metadata.drop_all should work, but we'll try to drop tables manually just in case.")
        else:
            print("PostgreSQL detected. Using CASCADE to ensure cleanup.")

        # Manually drop tables we know about, in reverse order of dependence
        tables_to_drop = ["mission_submissions", "missions", "scores", "games", "topics", "subjects", "users"]
        for table in tables_to_drop:
            try:
                print(f"Dropping table {table}...")
                if is_sqlite:
                    conn.execute(text(f'DROP TABLE IF EXISTS {table}'))
                else:
                    conn.execute(text(f'DROP TABLE IF EXISTS "{table}" CASCADE'))
            except Exception as e:
                print(f"Note: Could not drop {table}: {e}")
        
        conn.commit()

    print("Recreating all tables from scratch...")
    Base.metadata.create_all(bind=engine)
    
    print("Tables created. Seeding data...")
    seed_db.seed_data()
    print("ULTIMATE RESET COMPLETE.")

if __name__ == "__main__":
    ultimate_reset()
