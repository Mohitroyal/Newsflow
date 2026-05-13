const axios = require('axios');

async function testLogin() {
  try {
    const res = await axios.post('http://localhost:3000/api/login', {
      email: 'minnuluffy@gmail.com', // from the screenshot
      password: 'password' // guessing, or maybe it fails earlier
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.log("Error:", err.response ? err.response.data : err.message);
  }
}

testLogin();
