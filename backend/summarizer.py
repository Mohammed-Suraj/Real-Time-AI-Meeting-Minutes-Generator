import re

def summarize(text, is_final=False):
    if not text or len(text.strip()) < 10:
        return "No meaningful speech detected to summarize."

    sentences = [s.strip() for s in re.split(r'(?<=[.!?]) +', text) if len(s.strip()) > 6]

    if not sentences:
        return "No meaningful speech detected to summarize."

    key_points = sentences[:5]

    decision_words = ["decided", "agreed", "approved", "confirmed"]
    decisions = [s for s in sentences if any(w in s.lower() for w in decision_words)]

    action_words = ["will", "need to", "should", "assigned", "deadline"]
    actions = [s for s in sentences if any(w in s.lower() for w in action_words)]

    report = []
    report.append("KEY POINTS:")
    report += [f"- {s}" for s in key_points]

    report.append("\nDECISIONS:")
    report += [f"- {s}" for s in decisions[:3]] if decisions else ["- No decisions found"]

    report.append("\nACTION ITEMS:")
    report += [f"- {s}" for s in actions[:3]] if actions else ["- No action items found"]

    return "\n".join(report)
