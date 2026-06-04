import mysql from "mysql2";

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "massemail",
  port: 3306
});

db.connect((err) => {
  if (err) {
    console.log("❌ DB CONNECTION FAILED");
    console.log(err);
    return;
  }
  console.log("✅ Mass Email DB CONNECTED");
});

export default db;
