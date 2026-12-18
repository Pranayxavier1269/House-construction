# House Costs (React + Netlify Functions + MongoDB)

Track house construction bills. Everyone who signs in sees the same bills, on any phone.

    Browser (React)  ->  /api/* (Netlify Function)  ->  MongoDB Atlas
                         checks login + validates data

The MongoDB password and the JWT secret stay on the server. The browser only gets a sign-in token.

## 1. MongoDB Atlas (free)
1. Create a free M0 cluster at mongodb.com/atlas.
2. Database Access: add a database user with a strong password.
3. Network Access: add 0.0.0.0/0 (Netlify's addresses change, so a fixed IP list will not work).
4. Connect > Drivers: copy the connection string and put your password in it.

## 2. Local setup (Node 20+)
    npm install
    cp .env.example .env        # then fill in MONGODB_URI and JWT_SECRET
Make a secret with:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

## 3. Create logins (no public sign-up exists)
    npm run create-user -- you@example.com YourStrongPassword
Run it again for each family member. Running it again for the same email resets that password.

## 4. Run
    npm run dev        # opens http://localhost:8888 (app + API together)

## 5. Deploy to Netlify
Push to GitHub, import the repo in Netlify (settings are in netlify.toml).
Site settings > Environment variables: add MONGODB_URI, JWT_SECRET, MONGODB_DB (optional). Then deploy.

## Move your old bills in
In the old app: Backup > Show JSON backup > Copy. In this app: Backup > paste > Import pasted text.

## Where things are
- netlify/functions/api.mjs  the whole backend: login, validation, bills, budget
- scripts/create-user.mjs    create logins and reset passwords
- src/useStore.js            loading and saving from the browser
- src/api.js, src/Login.jsx  sign-in token and screen
- src/constants.js, src/styles.css, src/App.jsx, src/BillForm.jsx, src/Dialogs.jsx  the app itself
