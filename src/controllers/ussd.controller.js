const db = require('../config/database');

/**
 * Handle incoming USSD POST webhook from telecom aggregator
 */
async function handleUssd(req, res) {
  // Extract parameters from telecom POST body
  const { sessionId, phoneNumber, networkCode, text } = req.body;

  // Normalize phone number to handle URL-decoding '+' conversions
  const normalizedPhone = phoneNumber ? phoneNumber.replace(/\s+/g, '+') : '';

  try {
    // 1. Fetch user profile from database to determine language preference
    const { rows } = await db.query('SELECT * FROM users WHERE phone_number = $1', [normalizedPhone]);
    
    let lang = 'en';
    let userProfile = null;

    if (rows.length > 0) {
      userProfile = rows[0];
      lang = userProfile.language_preference || 'en';
    }

    // 2. Define Menu Translation Bundles
    const menus = {
      en: {
        welcome: `CON Welcome to AgriYouthConnect.\n1. Live Market Prices\n2. Agricultural Tips\n3. Registration Status`,
        cropChoice: `CON Choose crop for live prices:\n1. Maize (Ibigori)\n2. Beans (Ibihyimbo)\n3. Irish Potatoes (Ibirayi)`,
        farmingTip: `END AgriYouthTip: Rotate Maize with Beans to keep soil rich in nitrogen and prevent stem maggot pests.`,
        notRegistered: `END You are not registered yet. Please register using the AgriYouthConnect mobile app.`,
        regStatus: (name, district) => `END Status: Registered as ${name} in ${district} district.`,
        priceHeader: (crop) => `END Live ${crop} Prices:\n`,
        priceRow: (market, price) => `- ${market}: ${price} RWF/kg\n`,
        emptyPrices: `END Live prices are currently updating. Please try again soon.`
      },
      rw: {
        welcome: `CON Murakaza neza kuri AgriYouthConnect.\n1. Ibiciro ku Isoko\n2. Inama ku Buhinzi\n3. Amakuru y'Umuryango`,
        cropChoice: `CON Hitamo igihingwa urebe ibiciro:\n1. Ibigori\n2. Ibihyimbo\n3. Ibirayi`,
        farmingTip: `END Inama: Ubuhinzi buvangiye bw'ibigori n'ibihyimbo burinda ubutaka kandi bukarinda iminyorogoto.`,
        notRegistered: `END Ntabwo urandikwa. Nyabuneka iyandikishe ukoresheje mobile app ya AgriYouthConnect.`,
        regStatus: (name, district) => `END Amakuru: Wanditswe nka ${name} mu Karere ka ${district}.`,
        priceHeader: (crop) => `END Ibiciro by'${crop}:\n`,
        priceRow: (market, price) => `- ${market}: ${price} RWF/kg\n`,
        emptyPrices: `END Ibiciro biri kuvugururwa ubu. Ongera ugerageze mukanya.`
      }
    };

    const t = menus[lang] || menus['en'];

    // 3. Stateless Input State Machine Parser
    let response = '';

    if (text === '') {
      // Level 0: Main Menu
      response = t.welcome;
    } else if (text === '1') {
      // Level 1: Market Crop Options
      response = t.cropChoice;
    } else if (text === '2') {
      // Level 1: Farming Tips
      response = t.farmingTip;
    } else if (text === '3') {
      // Level 1: Registration Status Check
      if (userProfile) {
        response = t.regStatus(userProfile.full_name, userProfile.location_district);
      } else {
        response = t.notRegistered;
      }
    } else if (text.startsWith('1*')) {
      // Level 2: Fetching live prices from DB based on crop selection
      const selection = text.split('*')[1];
      let cropName = '';

      if (selection === '1') cropName = 'Maize';
      else if (selection === '2') cropName = 'Beans';
      else if (selection === '3') cropName = 'Irish Potatoes';

      if (cropName) {
        const priceQuery = await db.query(
          'SELECT market_hub, current_price_per_kg FROM market_prices WHERE crop_name = $1',
          [cropName]
        );

        if (priceQuery.rows.length > 0) {
          let priceList = t.priceHeader(cropName);
          for (const row of priceQuery.rows) {
            priceList += t.priceRow(row.market_hub, parseFloat(row.current_price_per_kg));
          }
          response = priceList.trim();
        } else {
          response = t.emptyPrices;
        }
      } else {
        response = t.welcome;
      }
    } else {
      // Fallback
      response = t.welcome;
    }

    // 4. Send raw text/plain string back to the aggregator instantly
    res.setHeader('Content-Type', 'text/plain');
    return res.status(200).send(response);
  } catch (error) {
    console.error('USSD processing failed:', error);
    res.setHeader('Content-Type', 'text/plain');
    return res.status(200).send(`END Connection error. Please try again.`);
  }
}

module.exports = {
  handleUssd,
};
