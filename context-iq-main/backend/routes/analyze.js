const express = require("express");
const router = express.Router();
const { spawn } = require("child_process");
const { getDb } = require("../db");

router.post("/", async (req, res) => {
  const { chatText } = req.body;

  if (!chatText || chatText.trim() === "") {
    return res.json({ error: "No chat text provided" });
  }

  const python = spawn("python", ["offline_ai.py"]);
  let output = "";
  let errorOutput = "";

  python.stdin.write(JSON.stringify({ chatText }));
  python.stdin.end();

  python.stdout.on("data", (data) => (output += data.toString()));
  python.stderr.on("data", (data) => (errorOutput += data.toString()));

  python.on("close", async () => {
    if (errorOutput.trim() !== "") {
      return res.json({ error: "Python error", raw: errorOutput });
    }

    let result;
    try {
      result = JSON.parse(output);
    } catch (err) {
      return res.json({ error: "Invalid JSON", raw: output });
    }

    const db = getDb();
    const saved = await db.collection("ai_results").insertOne({
      input: chatText,
      summary: result.summary,
      tasks: result.tasks,
      decisions: result.decisions,
      priority: result.priority,
      timestamp: new Date().toISOString(),
    });

    res.json({ ok: true, id: saved.insertedId, ...result });
  });
});

module.exports = router;
