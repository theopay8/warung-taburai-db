const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.PG_HOST || "localhost",
  port: process.env.PG_PORT || 15432,
  database: process.env.PG_DB || "warung_taburai",
  user: process.env.PG_USER || "admin",
  password: process.env.PG_PASS || "taburai2026",
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
