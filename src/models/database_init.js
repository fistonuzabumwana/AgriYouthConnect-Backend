const db = require('../config/database');

/**
 * Initializes the database schemas and seeds default market prices if empty.
 */
async function initializeDatabase() {
  try {
    // 1. Create Users table mapping uuid keys with role capabilities
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone_number VARCHAR(50) UNIQUE NOT NULL,
        full_name VARCHAR(150) NOT NULL,
        language_preference VARCHAR(10) DEFAULT 'en' CHECK (language_preference IN ('en', 'rw')),
        role VARCHAR(20) NOT NULL DEFAULT 'FARMER' CHECK (role IN ('FARMER', 'EXPERT', 'ADMIN')),
        hashed_password VARCHAR(255) NOT NULL,
        location_district VARCHAR(100),
        location_sector VARCHAR(100),
        crop_interests VARCHAR(50)[],
        farm_size_hectares NUMERIC(10, 2),
        expert_specialization VARCHAR(150),
        verified_status BOOLEAN DEFAULT FALSE
      );
    `);

    // Safely apply alterations for existing installations (drop NOT NULL restrictions)
    await db.query(`
      ALTER TABLE users ALTER COLUMN location_district DROP NOT NULL;
      ALTER TABLE users ALTER COLUMN location_sector DROP NOT NULL;
      ALTER TABLE users ALTER COLUMN crop_interests DROP NOT NULL;
    `);

    // Safely add any missing columns for backward compatibility
    const columnsToAdd = [
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'FARMER' CHECK (role IN ('FARMER', 'EXPERT', 'ADMIN'))",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS farm_size_hectares NUMERIC(10, 2)",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS expert_specialization VARCHAR(150)",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS verified_status BOOLEAN DEFAULT FALSE"
    ];

    for (const query of columnsToAdd) {
      try {
        await db.query(query);
      } catch (_) {
        // Suppress errors for columns or constraints that already exist
      }
    }

    // 2. Create MarketPrices table
    await db.query(`
      CREATE TABLE IF NOT EXISTS market_prices (
        id SERIAL PRIMARY KEY,
        crop_name VARCHAR(100) NOT NULL,
        market_hub VARCHAR(150) NOT NULL,
        current_price_per_kg NUMERIC(10, 2) NOT NULL,
        previous_price_per_kg NUMERIC(10, 2) NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('[DB Migration] Tables verified successfully.');

    // 3. Seed market prices if none exist
    const { rows } = await db.query('SELECT COUNT(*) FROM market_prices');
    const count = parseInt(rows[0].count, 10);

    if (count === 0) {
      console.log('[DB Migration] Seeding default commodity pricing arrays...');
      
      const seedPrices = [
        ['Maize', 'Kimironko Market', 360.0, 340.0],
        ['Maize', 'Musanze central Market', 330.0, 330.0],
        ['Beans', 'Nyabugogo Market', 640.0, 680.0],
        ['Beans', 'Rubavu Market', 670.0, 650.0],
        ['Coffee', 'Huye Coffee Station', 2950.0, 2950.0],
        ['Irish Potatoes', 'Musanze central Market', 460.0, 420.0],
        ['Irish Potatoes', 'Rubavu Market', 410.0, 430.0]
      ];

      for (const [crop, market, current, previous] of seedPrices) {
        await db.query(
          `INSERT INTO market_prices (crop_name, market_hub, current_price_per_kg, previous_price_per_kg)
           VALUES ($1, $2, $3, $4)`,
          [crop, market, current, previous]
        );
      }
      console.log('[DB Migration] Pricing arrays seeded successfully.');
    }
  } catch (error) {
    console.error('[DB Migration] Database initialization failed:', error);
  }
}

module.exports = {
  initializeDatabase,
};
