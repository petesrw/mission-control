Mission Control — คู่มือการใช้งาน (Quick Start)

สรุปสั้น ๆ
- โฟลเดอร์โปรเจค: C:\Users\PETESRW\clawd\mission-control
- ฟังก์ชันหลัก: บริหารงานเป็น ticket/mission, agents, conversations
- DB: mission-control.db (SQLite)
- Agent อัตโนมัติ: scripts/agent-mc-bot.js (auto-assign)

1) ติดตั้งครั้งแรก
- เปิด Git Bash หรือ PowerShell (แนะนำ Git Bash)
- เข้าโฟลเดอร์โปรเจค:
  cd /c/Users/PETESRW/clawd/mission-control
- ติดตั้ง dependencies:
  npm install --no-audit --no-fund
- ติดตั้ง Playwright (ถ้าต้องการสคริปต์ browser tests):
  npx playwright install

2) เตรียมฐานข้อมูล (ถ้ายังไม่ทำ)
- รัน migration เพื่อสร้าง schema:
  npm run db:migrate
- เติมข้อมูลตัวอย่าง (seed):
  npm run db:seed

3) รันแอปในโหมดพัฒนา
- รัน:
  npm run dev
- เปิดเบราว์เซอร์ที่: http://localhost:3000

4) Agent อัตโนมัติ (mc-bot)
- ไฟล์: scripts/agent-mc-bot.js
- พฤติกรรมเริ่มต้น: สร้าง agent ชื่อ `mc-bot` ถ้ายังไม่มี, ทุก 15s ค้นหา tasks ที่ยังไม่มีผู้รับ และมอบหมายให้ mc-bot พร้อมบันทึกลง task_activities
- รันแบบ foreground (debug):
  node scripts/agent-mc-bot.js
- รันแบบ background (แนะนำใช้ pm2):
  npm i -g pm2
  npx pm2 start scripts/agent-mc-bot.js --name mc-bot
  pm2 status
  pm2 logs mc-bot

5) การจัดการทีม / conversation
- สร้าง conversation (ตัวอย่าง): ดำเนินการผ่านฐานข้อมูล (มีสคริปต์ internal)
- ตัวอย่าง team ที่สร้าง: `team: software-house (Software House)` — conversation id บันทึกใน DB

6) คำสั่งยูทิลิตี้ใน package.json
- npm run dev       → รัน Next.js dev server
- npm run build     → สร้าง production build
- npm run start     → รัน production server
- npm run db:migrate→ รัน migration (src/lib/db/migrate.ts)
- npm run db:seed   → เติมข้อมูลตัวอย่าง
- npm run db:backup → สำรอง mission-control.db เป็นไฟล์ .backup
- npm run db:restore→ คืนค่าจากไฟล์ backup
- npm run db:reset  → ลบ DB เดิมแล้ว seed ใหม่

7) การแก้ปัญหาเบื้องต้น
- ถ้าคำสั่ง PowerShell ล้มเหลวเพราะ `&&` ให้ใช้ `;` หรือรันใน Git Bash
- ถ้า npm script ไม่พบไฟล์ .ts ให้ตรวจว่า src/lib/db/migrate.ts มีอยู่ (โครงการนี้มี schema.ts, seed.ts; ผมได้เพิ่ม migrate.ts)
- ดู logs ของ agent: pm2 logs mc-bot
- ตรวจสอบสถานะ pm2: pm2 status

8) ขยายความสามารถของ agent
- ปรับกฎ auto-assign (scripts/agent-mc-bot.js) เช่น assign by priority, by business_id, หรือ round-robin
- เชื่อมกับ internal API แทนการเขียน DB โดยตรง (ถ้ามี REST endpoint)
- ตั้งเป็น Windows service หรือใช้ pm2 startup เพื่อให้รันหลังรีบูท

9) เพิ่ม/ลบ agent ผ่าน DB (ตัวอย่าง SQL)
- เพิ่ม agent:
  INSERT INTO agents (id, name, role, description, avatar_emoji, status, is_master, created_at, updated_at)
  VALUES ('<uuid>','Name','Role','desc','🤖','standby',0,datetime('now'),datetime('now'));
- ลบ agent:
  DELETE FROM agents WHERE id = '<uuid>';

10) ติดต่อ/ช่วยเหลือ
- ถ้าต้องการให้ผม: รีสตาร์ท agent, เปลี่ยนกฎการมอบหมาย, สร้าง template issue, หรือเชื่อม GitHub Projects — บอกผมสั้น ๆ (ตัวอย่าง: “Restart agent”, “Make assign by priority”, “Create GitHub project”)

---
ไฟล์นี้สร้างโดย Clawdbot — ถ้าต้องการให้ผมเพิ่มรายละเอียดขั้นตอนแบบ step-by-step (screenshots, commands ที่ต้องคัดลอก) บอกได้เลย
