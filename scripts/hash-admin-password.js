// Run locally: ADMIN_PASSWORD='your-long-password' node scripts/hash-admin-password.js
const crypto=require("node:crypto");
const password=process.env.ADMIN_PASSWORD;
if(!password || password.length<14) { console.error("Set ADMIN_PASSWORD to a password of at least 14 characters."); process.exit(1); }
const salt=crypto.randomBytes(16).toString("hex");
const hash=crypto.scryptSync(password,salt,64).toString("hex");
console.log("scrypt$"+salt+"$"+hash);
