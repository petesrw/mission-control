Mission Control — คู่มือการใช้งานฉบับสมบูรณ์ (ติดตั้ง → ตรวจสอบ auto-assign)

สรุปโดยย่อ
- โฟลเดอร์โปรเจค: C:\Users\PETESRW\clawd\mission-control
- Database: mission-control.db (SQLite)
- Agent อัตโนมัติ: scripts/agent-mc-bot.js (auto-assign)

1) เตรียมเครื่อง (แนะนำ Git Bash)

- เปิด Git Bash
- เข้าโฟลเดอร์โปรเจค:
  cd /c/Users/PETESRW/clawd/mission-control

2) ติดตั้ง dependencies และ runtime

- ติดตั้งแพ็คเกจ:
  npm install --no-audit --no-fund
- ติดตั้ง Playwright (ถ้าต้องการ):
  npx playwright install

3) สร้าง schema และเติมข้อมูลเริ่มต้น

- สร้าง schema:
  npm run db:migrate
  (ไฟล์ migrate.ts จะอ่าน src/lib/db/schema.ts แล้วสร้างตารางทั้งหมด)
- เติมข้อมูลตัวอย่าง:
  npm run db:seed
  (จะสร้าง Charlie + agents + sample tasks + conversation)

4) รันแอปในโหมดพัฒนา

- รัน dev server (แนะนำรันในเทอร์มินัลแยก):
  npm run dev
- เปิดเบราว์เซอร์ที่:
  http://localhost:3000

5) ติดตั้ง pm2 และรัน mc-bot เป็น background

- ติดตั้ง pm2 (ครั้งเดียว):
  npm i -g pm2
- สตาร์ท mc-bot:
  npx pm2 start scripts/agent-mc-bot.js --name mc-bot
- ตรวจสถานะ:
  pm2 status
- ดู log แบบ realtime:
  pm2 logs mc-bot

6) พฤติกรรมของ mc-bot (auto-assign)

- mc-bot จะตรวจว่ามี agent ชื่อ 'mc-bot' ในตาราง agents หรือไม่ — ถ้าไม่มีจะสร้าง
- ทุก 15 วินาที จะ query:
  SELECT id, title FROM tasks WHERE assigned_agent_id IS NULL LIMIT 10
- ถ้าพบ task ที่ยังไม่ถูกมอบหมาย จะ:
  - UPDATE tasks SET assigned_agent_id = <mc-bot id>, status = 'assigned', updated_at = <now>
  - INSERT ลง task_activities เพื่อบันทึก action
  - พิมพ์ log เช่น: [mc-bot] assigned task <id> (<title>) to mc-bot

7) ตรวจสอบการมอบหมาย (verify end-to-end)

- ดู logs ของ mc-bot:
  pm2 logs mc-bot --lines 200
  คำที่ต้องหา: “[mc-bot] assigned task”

- เช็กใน DB ว่า mc-bot เป็นผู้รับของ tasks หรือไม่:
  node -e "const Database=require('better-sqlite3');const db=new Database('mission-control.db',{readonly:true});const agent=db.prepare(\"SELECT id FROM agents WHERE name='mc-bot'\").get();console.log('mc-bot id=',agent?agent.id:null);console.log(db.prepare('SELECT id,title,assigned_agent_id,status FROM tasks').all());"

- เช็กรายการ task ที่ mc-bot เป็นผู้รับ:
  node -e "const Database=require('better-sqlite3');const db=new Database('mission-control.db',{readonly:true});const agent=db.prepare(\"SELECT id FROM agents WHERE name='mc-bot'\").get(); if(!agent){console.log('mc-bot not found');process.exit()} const rows=db.prepare('SELECT id,title,status FROM tasks WHERE assigned_agent_id = ?').all(agent.id); console.log(rows)"

- ดู activity log:
  SELECT * FROM task_activities WHERE activity_type='auto_assign' ORDER BY created_at DESC LIMIT 50;

8) ทดสอบ flow แบบ manual

- สร้าง task ใหม่ที่ยังไม่มีผู้รับ:
  node -e "const Database=require('better-sqlite3');const db=new Database('mission-control.db');const {v4}=require('uuid');const id=v4();db.prepare(\"INSERT INTO tasks (id,title,status,priority,created_by_agent_id,business_id,created_at,updated_at) VALUES (?,?,?,?,?,?,datetime('now'),datetime('now'))\").run(id,'Test auto-assign task','inbox','normal',null,'default');console.log('created',id);db.close();"
- รอ 15–30 วินาที แล้วตรวจ:
  - pm2 logs mc-bot (ควรเห็น entry assigned)
  - ตรวจ tasks ใน DB ว่า assigned_agent_id ถูกตั้งเป็น mc-bot

9) รีสตาร์ท / อัปเดต mc-bot

- รีสตาร์ท:
  npx pm2 restart mc-bot
- ดู log:
  pm2 logs mc-bot --lines 200

10) ฟีเจอร์ที่แนะนำเพิ่มเติม

- Assign by priority
- Round-robin assignment
- Notify conversation เมื่อมอบหมาย
- Rate-limiting / backoff

11) กู้คืน / rollback

- ย้อน assignment:
  UPDATE tasks SET assigned_agent_id = NULL, status = 'inbox' WHERE assigned_agent_id = '<mc-bot-id>' AND status='assigned';
- สำรอง DB:
  cp mission-control.db mission-control.db.backup

12) คำสั่งสำคัญ (PowerShell-safe)

Set-Location -Path 'C:\Users\PETESRW\clawd\mission-control'
npm install --no-audit --no-fund
npm run db:migrate
npm run db:seed
Start-Process -NoNewWindow -FilePath 'cmd.exe' -ArgumentList '/c','npm run dev'
npm i -g pm2
npx pm2 start scripts/agent-mc-bot.js --name mc-bot

13) Troubleshooting สั้น ๆ

- หากเจอปัญหาให้ดู pm2 logs / ตรวจ permission ของ mission-control.db
- หาก npm script หาย ให้ตรวจว่าทรัพยากรไฟล์ .ts มีอยู่ (src/lib/db/schema.ts, seed.ts, migrate.ts)

14) ข้อเสนอเพิ่มเติมที่ผมช่วยได้

- เขียนกฎการมอบหมายตาม priority — ตอบ: "Make assign by priority"
- ส่งข้อความต้อนรับอัตโนมัติใน conversation — ตอบ: "Welcome message"
- สร้าง GitHub team mapping — ตอบ: "Create GitHub team"

--
เอกสารฉบับนี้ถูกบันทึกลงไฟล์ mission-control/USAGE_FULL.md โดยอัตโนมัติ
