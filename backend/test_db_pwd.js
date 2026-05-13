const mysql = require("mysql2");

const passwords = ["root@123", "Root@123", "", "root"];

function testPassword(index) {
    if (index >= passwords.length) {
        console.log("All tests done.");
        process.exit(1);
    }
    const password = passwords[index];
    console.log(`Testing password: "${password}"`);
    const connection = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: password,
        database: 'newsflow'
    });
    
    connection.connect((err) => {
        if (err) {
            console.log(`❌ Failed: ${err.message}`);
            testPassword(index + 1);
        } else {
            console.log(`✅ Success with: "${password}"`);
            connection.end();
            process.exit(0);
        }
    });
}

testPassword(0);
