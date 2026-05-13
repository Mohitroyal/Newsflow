const bcrypt = require('bcryptjs');
const db = require('./db');

async function updatePassword() {
  try {
    const hashedPassword = await bcrypt.hash('password', 10);
    
    db.query(
      "UPDATE users SET password = ? WHERE email = ?",
      [hashedPassword, 'minnuluffy@gmail.com'],
      (err, result) => {
        if (err) {
          console.error("Failed to update password:", err);
        } else {
          console.log(`Password updated successfully! New hash: ${hashedPassword}`);
        }
        process.exit();
      }
    );
  } catch (error) {
    console.error("Error hashing:", error);
  }
}

updatePassword();
