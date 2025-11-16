// backend/extractors.js
// Simple rule-based extractor for demo purposes

const ownerRegex = /\b(?:@|by\s+)([A-Z][a-zA-Z]+)/;
const taskVerbRegex = /\b(task|todo|please|assign|assigning|need to|we need to|must|should|action)\b/i;
const decisionRegex = /\b(decide|decision|decided|we will|we'll|agree|agreed|let's|lets|decide to|decided to)\b/i;
const dueDateRegex = /(?:by|due|on)\s+([A-Za-z0-9,\s]+)/i;

function extractFromText(text) {
  const results = [];
  const s = text;

  if (taskVerbRegex.test(s) || /\b(issue|fix|implement)\b/i.test(s)) {
    const owner = (s.match(ownerRegex) || [])[1] || null;
    const due = (s.match(dueDateRegex) || [])[1] || null;
    results.push({ type: 'task', text: s, owner, due });
  }
  if (decisionRegex.test(s)) {
    results.push({ type: 'decision', text: s });
  }
  if (s.trim().endsWith('?')) {
    results.push({ type: 'question', text: s });
  }
  return results;
}

module.exports = { extractFromText };
