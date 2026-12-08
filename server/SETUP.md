# Setting up the SpazConnections server

The server is a free Cloudflare Worker. It keeps the Wix admin key secret and checks who is
allowed to do what (shop access, admin actions, deleting accounts). All of this works from a phone.

Until it's set up, the website keeps working exactly like it does now.

## 1. Make a Cloudflare account
Go to **dash.cloudflare.com** and sign up (free). Verify your email.

## 2. Make a Wix API key
1. In a browser, go to **manage.wix.com/account/api-keys** (log in with your Wix account).
2. Tap **Generate API Key**. Name it `SpazConnections server`.
3. Give it access to **All site permissions** for the **SpazConnections** site (or at least
   *Wix Data* and *Members*).
4. Tap **Generate Key** and **copy** the key. Keep it somewhere private for step 4.
   Never paste it in a chat, a message or the GitHub repo.

## 3. Create the Worker from GitHub
1. In Cloudflare, open **Workers & Pages** → **Create** → **Import a repository**.
2. Connect GitHub and pick **OfficailSpazzy/spazconnections**.
3. Set **Root directory / Path** to `server`.
4. Leave the build command empty; the deploy command is `npx wrangler deploy`.
5. Tap **Deploy**. When it finishes, copy the Worker's address. It looks like
   `https://spazconnections-api.<something>.workers.dev`

## 4. Add the secret key
In the Worker, open **Settings** → **Variables and Secrets** → **Add**:
- Type: **Secret**
- Name: `WIX_API_KEY`
- Value: the key from step 2

Save, then open the Worker's address in your browser. You should see
`{"ok":true,"service":"spazconnections-api"}`.

## 5. Tell Claude the Worker address
Send Claude the address from step 3 (it is not secret). Claude will then:
- point the website at the server (`js/server.js`),
- lock the private Wix tables (Moderation, Reports, Products, Applications) so only the
  server can read and change them,
- test everything live.
