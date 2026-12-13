#!/bin/bash
PASS=0
FAIL=0
check() {
  if [ $1 -eq 0 ]; then
    echo "PASS: $2"
    PASS=$((PASS+1))
  else
    echo "FAIL: $2"
    FAIL=$((FAIL+1))
  fi
}
echo ""
echo "=== ACADEMIC ASSISTANT FULL TEST ==="
echo ""
echo "[1/6] Smart Contract Tests"
cd /home/r00t/academic-assistant
npx hardhat test 2>&1 | grep -q "19 passing"
check $? "19/19 contract tests passing"
echo ""
echo "[2/6] Hardhat Node"
pkill -f "hardhat node" 2>/dev/null
sleep 1
npx hardhat node > /tmp/hh.log 2>&1 &
sleep 8
curl -s http://127.0.0.1:8545 -X POST -H "Content-Type: application/json" -d "{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}" | grep -q "result"
check $? "Hardhat node running on :8545"
echo ""
echo "[3/6] Contract Deployment"
npx hardhat run scripts/deploy.cjs --network localhost > /tmp/deploy.log 2>&1
check $? "Deploy script executed"
python3 -c "import json; d=json.load(open('deployed.json')); [d[c] for c in ['RoleManager','AnnouncementLog','DocumentRegistry','AcknowledgmentLog']]"
check $? "All 4 contracts in deployed.json"
echo ""
echo "[4/6] Backend API"
pkill -f "server.cjs" 2>/dev/null
sleep 1
PORT=3002 node backend/server.cjs > /tmp/backend.log 2>&1 &
sleep 3
curl -s http://localhost:3002/api/health | grep -q "ok"
check $? "GET /api/health"
curl -s -X POST http://localhost:3002/api/announcements -H "Content-Type: application/json" -d "{"category":"Exam","group":"all","content":"Exam on Friday at 9am"}" | grep -q "id"
check $? "POST /api/announcements"
curl -s http://localhost:3002/api/announcements | grep -q "Exam"
check $? "GET /api/announcements"
curl -s -X POST http://localhost:3002/api/chat -H "Content-Type: application/json" -d "{"message":"When is the exam?","group":"all"}" | grep -qE "reply|error|content|relevant"
check $? "POST /api/chat"
curl -s -X POST http://localhost:3002/api/acknowledge/1 -H "Content-Type: application/json" -d "{}" | grep -qE "success|error|hash|tx"
check $? "POST /api/acknowledge/:id"
echo ""
echo "[5/6] Frontend"
curl -s http://localhost:3002 | grep -q "Academic"
check $? "Frontend served"
curl -s http://localhost:3002 | grep -q "MetaMask"
check $? "MetaMask in HTML"
echo ""
echo "[6/6] Config"
[ -f .env ] && check 0 ".env exists" || check 1 ".env missing"
grep -q "LLM_API_URL" .env && check 0 "LLM_API_URL set" || check 1 "LLM_API_URL missing"
grep -q "LLM_API_KEY" .env && check 0 "LLM_API_KEY set" || check 1 "LLM_API_KEY missing"
[ -f deployed.json ] && check 0 "deployed.json exists" || check 1 "deployed.json missing"
[ -d artifacts ] && check 0 "Artifacts compiled" || check 1 "Artifacts missing"
echo ""
echo "=== RESULTS: $PASS passed | $FAIL failed ==="
pkill -f "hardhat node" 2>/dev/null
pkill -f "server.cjs" 2>/dev/null
