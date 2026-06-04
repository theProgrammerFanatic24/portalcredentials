import express from "express";
import multer from "multer";
import db from "./db.js";
import { parse } from "csv-parse";
import nodemailer from "nodemailer";
import { google } from "googleapis";

const app = express();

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
    let template =
        "Hello {db.displayname}},Please be aware we reset your password in order for you to access your account,Your username is: {db.username}},Your new temporary Password is: {db.password}}";

    const smptpTransport = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            type: "OAuth2",
            user: "intiit123@gmail.com",
            
            refreshToken: smptpVar.auth.refreshToken,
            accessToken: smptpVar.auth.accessToken
        }
    });

    smptpTransport.verify((err, success) => {
        console.log(err || "SMTP verified");
    });

    db.query(
        'SELECT display_name,user_name,password,personal_email FROM temp_entra_students WHERE status="pending"',
        (error, results) => {
            if (error) {
                console.log("DB SELECT ERROR:", error);
                return;
            } else {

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
                <a href="https://mystudentportal.amg.edu/CMCPortal/" target="_blank">
                https://mystudentportal.amg.edu/CMCPortal/
                </a>
                </p>
                
                <p>
                Please be aware you also have access to the school email on Outlook with the exact same credentials.
                </p>
                
                <p>
                <a href="https://www.outlook.office365.com/mail" target="_blank">
                https://www.outlook.office365.com/mail
                </a>
                </p>
                `;
                
                    console.log(template)
                
                    const mailOptions = {
                        from: "intiit@gmail.com",
                        to: toEmail,
                        subject: "Student Portal Access",
                        html: template
                    };
                
                    // 🔴 ONLY CHANGE IS HERE
                    setTimeout(() => {
                
                        smptpTransport.sendMail(mailOptions,(err, info) => {
                            if (err) {
                                console.log("EMAIL ERROR:", err);
                            } else {
                                console.log("EMAIL SENT:", info.response);
                            }
                        });
                
                    }, i * 20 * 60 * 1000); // 20 minutes spacing
                }
            }
        }
    );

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