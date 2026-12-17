SETUP (Node.js 18+ on your company server)
1. cd bid-crm && npm install
2. Set env vars:  JWT_SECRET=<long random text>  ALLOWED_DOMAIN=cushwake.com  PORT=3000  DB_FILE=/data/crm.db
3. npm start   -> open http://SERVER:3000  (put it behind your company HTTPS / reverse proxy)
4. FIRST sign-up becomes Admin (sign up yourself first). Others become Agents; Admin can promote in Users.
5. Import old Smartsheet data (optional):  node import.js "Commercial Bids (Submissions).xlsx"
