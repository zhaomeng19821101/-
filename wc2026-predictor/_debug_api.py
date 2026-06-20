# Debug: check what Flask server actually has
import urllib.request, json

# Check groups
data = json.loads(urllib.request.urlopen("http://127.0.0.1:5000/api/groups").read())
g = data["groups"]
print(f"API /api/groups: {len(g)} groups")
print(f"Groups: {sorted(g.keys())}")
print(f"A: {g['A']}")

# Check tournament info
try:
    info = json.loads(urllib.request.urlopen("http://127.0.0.1:5000/api/tournament_info").read())
    print(f"Tournament info: {json.dumps(info, indent=2, ensure_ascii=False)[:500]}")
except:
    print("No /api/tournament_info")

# Check a predict endpoint  
try:
    pred = json.loads(urllib.request.urlopen("http://127.0.0.1:5000/api/predict/%E8%A5%BF%E7%8F%AD%E7%89%99/%E5%A2%A8%E8%A5%BF%E5%93%A5").read())
    print(f"Predict OK: {pred.get('method', 'unknown')}")
except Exception as e:
    print(f"Predict error: {e}")
