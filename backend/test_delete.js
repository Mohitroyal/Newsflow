const db = require('./db');

db.query("DELETE FROM news WHERE id = ?", [1], (err, result) => {
  if (err) {
    console.error("Delete Error:", err);
  } else {
    console.log("Delete Success:", result);
  }
  process.exit();
});
