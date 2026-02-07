คู่มือย่อ: รัน Mission Control (Local Dev)

ตำแหน่งไฟล์: C:\Users\PETESRW\clawd\mission-control

ข้อจำเป็น
- Node.js >= 18 (ทดสอบบน v24.11.1)
- Git, PowerShell, SQLite (ไฟล์)
- .env.local ที่ตั้งค่าแล้ว

1) เตรียม repo
- เปิด PowerShell ในโฟลเดอร์ข้างต้น
- (ถ้าต้องอัพเดต) git pull origin main

2) ติดตั้ง dependencies
- npm ci

3) ตั้งค่า environment
- สร้าง/แก้ไฟล์ .env.local
  ตัวอย่างค่าจำเป็น:
  DATABASE_PATH=./mission-control.db
  OPENCLAW_GATEWAY_URL=ws://127.0.0.1:18789
  OPENCLAW_GATEWAY_TOKEN=<your-token>
  MISSION_CONTROL_URL=http://localhost:3000

4) สำรองฐานข้อมูล (ถ้ามี)
- Copy-Item .\mission-control.db .\mission-control.db.backup -Force

5) รัน migrations + seed
- npm run db:seed
- หาก seed แจ้งว่า Charlie already exists → DB มีข้อมูลอยู่แล้ว ถ้าต้องการ clean ให้สำรองแล้วลบ mission-control.db แล้วรัน seed ใหม่

6) รันแอปในโหมดพัฒนา
- npm run dev  (หรือดูใน package.json ว่าใช้สคริปต์ใด)
- เปิด http://localhost:3000

7) Watchdog / Abort-long-runs
- รันสคริปต์ watchdog:
  powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\PETESRW\clawd\scripts\abort-long-runs.ps1"
- Log ที่: C:\Users\PETESRW\clawd\logs\abort-long-runs.log
- แนะนำตั้งเป็น Scheduled Task สำหรับการรันอัตโนมัติ

8) สคริปต์ demo (ที่เพิ่มโดยผู้ช่วย)
- scripts/create-and-run-task.js  — สร้าง task + dispatch (payload ตัวอย่าง)
- scripts/verify-task.js        — ตรวจ build/test/http
- เรียกแบบอ่าน .env.local: node .\scripts\run-demo-with-env.js

9) ปัญหาที่พบบ่อย
- ข้อผิดพลาด Sqlite (duplicate column): แก้ src/lib/db/schema.ts หรือ wipe+seed หลังสำรอง
- ไม่มี OPENCLAW env → สคริปต์ dispatch จะล้มเหลว
- โปรเจกต์ Next: verify-task อาจถือว่า build ผิดแม้ "Compiled successfully" หาก script คิดผิดพลาด (ปรับได้)

10) คำสั่งแนะนำแบบคัดลอก/วาง (PowerShell)
# ตั้ง env จาก .env.local แล้วรัน demo
node .\scripts\run-demo-with-env.js

# หรือ ตั้ง env session แล้วรัน
$env:OPENCLAW_GATEWAY_URL = 'ws://127.0.0.1:18789'
$env:OPENCLAW_GATEWAY_TOKEN = '<token>'
node .\scripts\create-and-run-task.js "Demo title" "Description"

เพิ่มเติม
- ถ้าต้องการ ผมช่วยตั้ง Scheduled Task (Windows) ให้รัน watchdog ทุก N นาที
- ผมสามารถปรับ verify-task.js ให้ยืดหยุ่นตามโปรเจกต์ของคุณ (skip tests, tolerances)

ถ้าต้องการเอกสารเพิ่มเติมแบบละเอียด (deploy, Convex, หรือ CI) บอกผม: "Extend README" หรือระบุหัวข้อที่ต้องการเพิ่มเติม
