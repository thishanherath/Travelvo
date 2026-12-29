# MongoDB Atlas setup (free M0 cluster)

The backend uses only MongoDB Atlas. The app data is stored in collections.
Uploaded images are stored in GridFS (collections `uploads.files` and `uploads.chunks`).

## 1. Create the free cluster

1. Sign in at https://cloud.mongodb.com and create a free **M0** cluster.
2. Create a database user in **Database Access** (read/write on the database).
3. Open **Network Access** and add your IP address. For a quick local test you can allow `0.0.0.0/0`, but remove it later.

## 2. Get the connection string

1. Open **Database > Connect > Drivers > Node.js**.
2. Copy the `mongodb+srv://...` string.
3. Replace `<db_password>` with the password of the database user.
4. Put the database name before the `?`: `...mongodb.net/lankaexplore?retryWrites=true&w=majority`.

## 3. Put it in `backend/.env`

```
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/lankaexplore?retryWrites=true&w=majority
MONGODB_DB=lankaexplore
```

If your password has special characters such as `@`, `:` or `/`, encode them first
(for example `@` becomes `%40`).

## 4. Start the backend

```
cd backend
npm start
```

On first start the backend creates indexes, adds the starter data (25 destinations,
categories, provinces, districts, 5 articles), creates the admin user from
`ADMIN_EMAIL` and `ADMIN_PASSWORD`, and seeds the ID counters.

## Atlas notes

- Use a paid cluster or Atlas App Services only if you need them. Nothing here needs a paid plan.
- Free clusters pause after inactivity. Open Atlas to resume them, then start the backend.
- Do not connect from a serverless host with many short-lived instances. One backend process is enough.
- Recommended Atlas backup for production data: enable **Cloud Backup** or take `mongodump` backups yourself.
- `GET http://127.0.0.1:8787/api/health` returns `destinations: 25` when the database has starter data.
- Run the API checks (with the backend running): `cd backend && npm run test:api`.
