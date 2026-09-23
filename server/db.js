import mysql from "mysql2";

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "massemail",
  port: 3306,
  waitForConnections: true,
  connectionLimit: 10
});

db.getConnection((err, connection) => {
  if (err) {
    console.log("❌ DB CONNECTION FAILED");
    console.log(err);
    return;
  }
  console.log("✅ Mass Email DB CONNECTED");
  connection.release();
});

export default db;