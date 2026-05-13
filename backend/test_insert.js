const db = require("./db");

db.query("SHOW TABLES", (err, result) => {
  if (err) console.error("SHOW TABLES Error:", err);
  else console.log("Tables:", result);
  
  db.query("DESCRIBE users", (err, result) => {
    if (err) console.error("DESCRIBE users Error:", err);
    else console.log("Users Table:", result);

    const name = "Test User";
    const email = "test@example.com";
    const password = "password";
    const role = "user";
    const prefsStr = null;

    db.query(
      "INSERT INTO users (name, email, password, role, layout_preferences) VALUES (?, ?, ?, ?, ?)",
      [name, email, password, role, prefsStr],
      (err, result) => {
        if (err) console.error("INSERT Error:", err);
        else console.log("INSERT Success:", result);
        process.exit();
      }
    );
  });
});
