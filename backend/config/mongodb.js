const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri =
  process.env.MONGO_URI ||
  "mongodb://admin:taburai2026@localhost:17017/warung_taburai?authSource=admin";

let client;
let db;

async function connectMongoDB() {
  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db("warung_taburai");
    console.log("✅ MongoDB connected successfully");
    return db;
  } catch (error) {
    console.error("❌ MongoDB connection error:", error);
    process.exit(1);
  }
}

function getDB() {
  if (!db) {
    throw new Error("MongoDB not initialized. Call connectMongoDB() first.");
  }
  return db;
}

function closeMongoDB() {
  if (client) {
    client.close();
    console.log("MongoDB connection closed");
  }
}

module.exports = { connectMongoDB, getDB, closeMongoDB };
