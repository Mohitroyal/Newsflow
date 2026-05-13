const axios = require('axios');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: '../.env' }); // or whichever env file has JWT_SECRET
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function testDelete() {
  try {
    const secret = process.env.JWT_SECRET || "fallback_super_secret_key_123";
    const token = jwt.sign(
      { id: 17, role: 'admin' },
      secret,
      { expiresIn: "1d" }
    );
    console.log("Token generated:", token);

    const delRes = await axios.delete('http://localhost:3000/api/news/24', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log("Delete success:", delRes.data);
  } catch (err) {
    console.error("Error:", err.response ? err.response.data : err.message);
  }
}

testDelete();
