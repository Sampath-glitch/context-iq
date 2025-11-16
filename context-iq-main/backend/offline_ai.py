import json
import re
import sys

# --------------------------
# CLEAN TEXT
# --------------------------
def clean_text(text):
    text = re.sub(r"\[\d+\/\d+\/\d+.*?\]", "", text)       # remove timestamps like [12/02/2024, 9:00 PM]
    text = re.sub(r"[A-Za-z]+:", "", text)                # remove speaker names like Ravi:
    text = re.sub(r"\s+", " ", text)                      # remove extra spaces
    return text.strip()

# --------------------------
# NORMALIZE TASK TEXT (ACTIONABLE)
# --------------------------
def normalize_task(text):
    t = text.lower()

    replacements = [
        "we need to", "need to", "we should", "should",
        "we will", "must", "let's", "lets", "please",
        "team needs to", "i need to", "we have to"
    ]

    for r in replacements:
        t = t.replace(r, "")

    # remove remaining leading speaker names if any
    t = re.sub(r"^[A-Za-z]+:\s*", "", t)

    t = t.strip()

    # Capitalize first letter
    return t.capitalize() if t else t

# --------------------------
# SUMMARY
# --------------------------
def generate_summary(text):
    sentences = [s.strip() for s in text.split(".") if len(s.strip()) > 0]

    if len(sentences) <= 2:
        return [" ".join(sentences)]

    keywords = ["final", "decision", "need", "should", "must", "urgent", "plan"]

    scored = [(sum(k in s.lower() for k in keywords), s) for s in sentences]
    scored.sort(reverse=True)

    return [" ".join([s for _, s in scored[:2]])]

# --------------------------
# TASK EXTRACTION (RAW)
# --------------------------
TASK_KEYWORDS = [
    "should", "must", "need to", "finish", "prepare", "work on",
    "update", "fix", "later", "next week", "no rush", "maybe",
    "plan", "we need to", "we should"
]

def extract_tasks(lines):
    return [l.strip() for l in lines if any(k in l.lower() for k in TASK_KEYWORDS)]

# --------------------------
# DECISION EXTRACTION
# --------------------------
DECISION_KEYWORDS = ["we decided", "final decision", "confirmed", "we will", "team decided"]

def extract_decisions(lines):
    return [l.strip() for l in lines if any(k in l.lower() for k in DECISION_KEYWORDS)]

# --------------------------
# PRIORITY FOR EACH TASK
# --------------------------
def get_task_priority(task):
    task_lower = task.lower()

    urgent_words = ["today", "urgent", "asap", "tomorrow", "deadline"]
    medium_words = ["should", "need to", "must", "fix", "update", "create", "complete", "finish"]
    low_words = ["later", "next week", "no rush", "maybe"]

    if any(w in task_lower for w in urgent_words):
        return "High"
    if any(w in task_lower for w in medium_words):
        return "Medium"
    if any(w in task_lower for w in low_words):
        return "Low"

    return "Low"

# --------------------------
# OVERALL PRIORITY
# --------------------------
def get_overall_priority(tasks, decisions):
    high = sum(1 for t in tasks if t["priority"] == "High")
    medium = sum(1 for t in tasks if t["priority"] == "Medium")

    if high >= 2 or len(decisions) >= 2:
        return "High"
    if medium >= 2:
        return "Medium"
    return "Low"

# --------------------------
# MAIN
# --------------------------
if __name__ == "__main__":

    raw = sys.stdin.read().strip()
    chat_text = "Test input" if not raw else json.loads(raw)["chatText"]

    cleaned = clean_text(chat_text)
    lines = cleaned.split(".")

    summary = generate_summary(cleaned)
    raw_tasks = extract_tasks(lines)
    decisions = extract_decisions(lines)

    tasks_with_priority = [
        {
            "task": normalize_task(t),
            "priority": get_task_priority(t)
        }
        for t in raw_tasks
    ]

    overall_priority = get_overall_priority(tasks_with_priority, decisions)

    output = {
        "ok": True,
        "summary": summary,
        "tasks": tasks_with_priority,
        "decisions": decisions,
        "priority": overall_priority
    }

    print(json.dumps(output))
