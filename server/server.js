import "dotenv/config";
import express from "express";
import multer from "multer";
import db from "./db.js";
import { parse } from "csv-parse";
import nodemailer from "nodemailer";
import { google } from "googleapis";

const app = express();
app.use(express.json());

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    "http://localhost:3009/oauth/callback"
);

/* ============================
   MULTER CONFIG
============================ */
const upload = multer({
    storage: multer.memoryStorage()
});

/* ============================
   SERVE REACT BUILD
============================ */
app.use(express.static("dist"));

app.get("/", (req, res) => {
    res.redirect("/login");
});

app.get("/login", (req, res) => {
    res.sendFile(process.cwd() + "/dist/index.html");
});

app.get("/maininterface", (req, res) => {
    res.sendFile(process.cwd() + "/dist/index.html");
});

app.post("/maininterface", (req, res) => {
    res.redirect("/maininterface");
});

/* ============================
   CSV IMPORT ROUTE
============================ */
app.post("/import", upload.single("upload"), (req, res) => {
    console.log("REQ.FILE =", req.file);
    console.log("Import Route HIT");

    if (!req.file) {
        res.status(400).send("Error File Not Uploaded");
        return;
    }

    parse(
        req.file.buffer.toString("utf8").replace(/^\uFEFF/, ""),
        {
            columns: true,
            skip_empty_lines: true,
            trim: true
        },
        (error, records) => {
            if (error) {
                console.log("CSV PARSE ERROR:", error);
                res.status(400).send("Error");
                return;
            }

            console.log("PARSE COMPLETE — rows =", records.length);
            console.log("CSV HEADERS =", Object.keys(records[0]));

            const headers_to_upload = records.map(item => ({
                display_name: item["DisplayName"],
                user_name: item["Username"],
                password: item["Password"],
                personal_email: item["PersonalEmail"] || null,
                status: "pending"
            }));

            const db_upload = headers_to_upload.map(item => [
                item.display_name,
                item.personal_email,
                item.user_name,
                item.password,
                item.status
            ]);

            console.log("=== INSERT POINT HIT ===");

            db.query("DELETE FROM temp_entra_students;", err => {
                if (err) {
                    console.log("DB ERROR:", err);
                    res.status(500).send("Database Deallocation failed");
                    return;
                }

                db.query("ALTER TABLE temp_entra_students AUTO_INCREMENT = 1;", err => {
                    if (err) {
                        console.log("DB ERROR:", err);
                        res.status(500).send("Auto-increment reset failed");
                        return;
                    }

                    db.query(
                        "INSERT INTO temp_entra_students (display_name, personal_email, user_name, password, status) VALUES ?",
                        [db_upload],
                        (err, result) => {
                            if (err) {
                                console.log("DB ERROR:", err);
                                res.status(500).send("Database insert failed");
                                return;
                            }

                            console.log("INSERT COMPLETE — rows inserted:", result.affectedRows);
                            res.send(
                                "DELETE OK | ID RESET | INSERT OK | Rows Inserted: " +
                                result.affectedRows
                            );
                        }
                    );
                });
            });
        }
    );
});

/* ============================
   SHARED SMTP STATE (IN MEMORY)
============================ */
let smptpVar = {
    auth: {
        accessToken: null,
        refreshToken: null
    }
};

/* ============================
   OAUTH CALLBACK
============================ */
app.get("/oauth/callback", async (req, res) => {
    const authCode = req.query.code;
    console.log("Received authorization code:", authCode);



    const { tokens } = await oauth2Client.getToken(authCode);
    console.log("Tokens:", tokens);

    smptpVar.auth.accessToken = tokens.access_token;
    smptpVar.auth.refreshToken = tokens.refresh_token;

    console.log("OAuth tokens stored in smptpVar");
    res.send("Authorization complete. You can close this tab.");
});

/* ============================
   SEND EMAIL ROUTE
============================ */
app.post("/sendemail", async (req, res) => {
    const isBloomfield = req.body.campus === "Bloomfield";
    const ccList = isBloomfield ? "s.martinez@amg.edu" : undefined;
    const replyToList = isBloomfield
        ? "i.ratul@amg.edu, s.martinez@amg.edu"
        : "i.ratul@amg.edu";
    let template =
        "Hello {db.displayname}},Please be aware we reset your password in order for you to access your account,Your username is: {db.username}},Your new temporary Password is: {db.password}}";

    const smptpTransport = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            type: "OAuth2",
            user: "amgcredentialsender@gmail.com",
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            refreshToken: smptpVar.auth.refreshToken,
            accessToken: smptpVar.auth.accessToken
        }
    });

    smptpTransport.verify((err, success) => {
        console.log(err || "SMTP verified");
    });

    db.getConnection((connErr, connection) => {
        if (connErr) {
            console.log("DB CONNECTION ERROR:", connErr);
            return;
        }

        connection.query(
            'SELECT display_name,user_name,password,personal_email FROM temp_entra_students WHERE status="pending"',
            (error, results) => {
                if (error) {
                    console.log("DB SELECT ERROR:", error);
                    connection.release();
                    return;
                }

                let completedCount = 0;
                const totalToSend = results.length;

                for (let i = 0; i < results.length; i++) {
                    let displaynameval = results[i].display_name
                    let user_nameval = results[i].user_name
                    let password_val = results[i].password
                    let personal_email = results[i].personal_email
                    let toEmail = personal_email

                    console.log("Hello There " + " " + displaynameval)

                    template = `
                <p>Hello ${displaynameval},</p>
                
                <p>
                Please be aware we reset your password in order for you to access your account.
                </p>
                
                <p>
                <strong>Your username is:</strong>
                <span style="color:#c026d3; font-weight:bold;">
                  ${user_nameval}
                </span><br>
                
                <strong>Your new temporary password is:</strong>
                <span style="color:#16a34a; font-weight:bold;">
                  ${password_val}
                </span>
                
                </p>
                
                <p>
                Please log in using the following link and click on <strong>Student Portal</strong> to complete registration:
                </p>
                
                <p>
                <a href="https://amg.students.vias-campus.tech/" target="_blank">
                https://amg.students.vias-campus.tech/
                </a>
                </p>
                
                <p>
                Please be aware you also have access to the school email on Outlook with the exact same credentials.
                </p>
                
                <p>
                <a href="https://outlook.cloud.microsoft.com/mail" target="_blank">
                https://outlook.cloud.microsoft.com/mail
                </a>
                </p>

                <p style="font-size:12px; color:#6b7280;">
                <strong>Disclaimer:</strong> This inbox is not monitored. For questions, comments, and concerns regarding account access, please email
                <a href="mailto:i.ratul@amg.edu">i.ratul@amg.edu</a>
                with your full name and question.
                </p>
                `;

                    console.log(template)

                    const mailOptions = {
                        from: "amgcredentialsender@gmail.com",
                        replyTo: replyToList,
                        cc: ccList,
                        to: toEmail,
                        subject: "Student Portal Access",
                        html: template
                    };

                    setTimeout(() => {

                        smptpTransport.sendMail(mailOptions, (err, info) => {
                            if (err) {
                                console.log("EMAIL ERROR:", err);
                            } else {
                                console.log("EMAIL SENT:", info.response);
                            }

                            completedCount++;
                            if (completedCount === totalToSend) {
                                console.log("All emails processed — releasing DB connection.");
                                connection.release();
                            }
                        });

                    }, i * 20 * 60 * 1000); // 20 minutes spacing
                }
            }
        );
    });

    res.send("Send email route hit — SMTP verify executed");
});
/* ============================
   REGISTER PLACEHOLDER
============================ */
app.get("/register", (req, res) => {
    res.send("Congrats on successfully logging in");
});

/* ============================
   SERVER START
============================ */
app.listen(3009, "0.0.0.0", () => {
    console.log("Server running on 3009");
});