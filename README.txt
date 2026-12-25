DUKAAN SAATHI with login - deploying on Render (soft launch)

1. Database (free): sign up at neon.tech, create a project, copy the connection string.
2. Put ALL files in this folder into a GitHub repository.
3. Render: New > Web Service (NOT Static Site) > choose the repository.
   Build command: npm install     Start command: npm start
   Environment variable: DATABASE_URL = the Neon connection string
   Environment variable: DATA_KEY = a long random text (20+ characters).
   Keep a private copy: if it is lost, the saved shop data cannot be read.
4. Open the new https link.

MOVING FROM THE OLD LINK
Shop data is stored per web address. On the old link: Settings > Save backup file.
On the new link: Settings > Restore backup, then tap the person icon > Create account.

GOOD TO KNOW
- Free Render services sleep after 15 minutes idle; the first open can take about a minute.
- Don't use Render's free Postgres: it expires after 30 days.
- Partners: log in with the same number and password on each phone. The second phone's
  bills are numbered B0001, B0002...
- Two phones can bill offline; changes are merged on sync. If both edit the same
  detail (say a price), the phone that syncs last wins. Offline, stock on each phone
  is only as fresh as its last sync.
- Shop data is encrypted in the database. You, holding DATA_KEY, can still read it.
- Forgot password: the shopkeeper uses the recovery code. If that is lost too, run on your computer
  (after checking it is really them):  DATABASE_URL="..." node reset.js 9876543210
