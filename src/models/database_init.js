const db = require('../config/database');

/**
 * Initializes the database schemas and seeds default market prices if empty.
 */
async function initializeDatabase() {
  try {
    // 1. Create Users table mapping uuid keys
    await db.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone_number VARCHAR(50) UNIQUE NOT NULL,
        full_name VARCHAR(150) NOT NULL,
        language_preference VARCHAR(10) DEFAULT 'en',
        location_district VARCHAR(100) NOT NULL,
        location_sector VARCHAR(100) NOT NULL,
        crop_interests VARCHAR(50)[] NOT NULL,
        hashed_password VARCHAR(255) NOT NULL
      );
    `);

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
