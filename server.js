require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());  
app.use(express.json());

const snow = axios.create({
  baseURL: `${process.env.SNOW_INSTANCE}/api/now/table`,
  auth: {
    username: process.env.SNOW_USER,
    password: process.env.SNOW_PASS,
  },
  headers: { "Content-Type": "application/json" },
});

app.get("/", (req, res) => {
  res.send("ServiceNow ChatOps bot is running");
});

app.post("/create", async (req, res) => {
  try {
    const { short_description, description, posted_by, email } = req.body;

    const response = await snow.post("/incident", {
      short_description,
      description: `Post By: ${posted_by}\nEmail: ${email}\n\n${description}`,
      contact_type: "chat",
      urgency: "3",
    });

    res.json({
      message: "Incident created",
      number: response.data.result.number,
      sys_id: response.data.result.sys_id,
    });
  } catch (err) {
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

app.get("/read/:number", async (req, res) => {
  try {
    const response = await snow.get(
      `/incident?sysparm_query=number=${req.params.number}`
    );

    res.json(response.data.result[0] || { error: "Incident not found" });
  } catch (err) {
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

app.post("/comment/:number", async (req, res) => {
  try {
    const { comment, posted_by, email } = req.body;

    const find = await snow.get(
      `/incident?sysparm_query=number=${req.params.number}`
    );

    const incident = find.data.result[0];
    if (!incident) return res.status(404).json({ error: "Incident not found" });

    await snow.patch(`/incident/${incident.sys_id}`, {
      comments: `Post By: ${posted_by}\nEmail: ${email}\n\n${comment}`,
    });

    res.json({ message: "Comment added" });
  } catch (err) {
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Running on port ${PORT}`));