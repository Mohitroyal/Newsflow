const axios = require('axios');

async function test() {
  const url = 'https://mohit12365-newsflow-backend.hf.space/api/login';
  console.log("Testing POST to:", url);
  try {
    const res = await axios.post(url, {
      email: 'test@example.com',
      password: 'password'
    });
    console.log("Success:", res.data);
  } catch (err) {
    console.error("Error Status:", err.response?.status);
    console.error("Error Data:", err.response?.data);
  }
}

test();
