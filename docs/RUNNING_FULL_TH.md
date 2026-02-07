คู่มือฉบับเต็ม (ภาษาไทย) — รัน Mission Control (Local Development)

ภาพรวม
-------
เอกสารนี้อธิบายวิธีตั้งค่าและรันโปรเจกต์ Mission Control บนเครื่องท้องถิ่น (Windows) รวมทั้งการเตรียม environment, การสำรอง/seed ฐานข้อมูล, การรัน watchdog และการใช้งาน pipeline เดโมที่เพิ่มเติมเข้ามา

ข้อกำหนดพื้นฐาน
-----------------
- Node.js >= 18 (ทดสอบกับ v24.11.1)
- Git
- PowerShell (หรือ WSL/bash ถ้าถนัด)
- SQLite (ไฟล์ฐานข้อมูล)
- npm (มาพร้อม Node.js)

โครงสร้างโฟลเดอร์หลัก
----------------------
- C:\Users\PETESRW\clawd\mission-control — root ของโปรเจกต์
- scripts/ — สคริปต์ช่วยเหลือ (db seed, demo, dispatch)
- src/ — โค้ดต้นทางของ Mission Control
- docs/ — เอกสารภายใน (รวมไฟล์นี้)
- .env.local — คอนฟิกเฉพาะเครื่อง (ต้องสร้างเอง; ห้าม commit)
- mission-control.db — ไฟล์ SQLite (ถูกสร้างโดย migrations/seed)

1) เตรียม repository
---------------------
เปิด PowerShell แล้วเข้าโฟลเดอร์โปรเจกต์:

cd C:\Users\PETESRW\clawd\mission-control

ถ้าต้องการอัพเดตจากรีโมท:

git pull origin main

2) ติดตั้ง dependencies
-----------------------
ติดตั้ง dependencies ตามที่ระบุใน package.json:

npm ci

หมายเหตุ: หากต้องติดตั้ง package เพิ่มเติม (เช่น ws) ให้รัน:

npm install ws --no-audit --no-fund

3) ตั้งค่า environment (.env.local)
----------------------------------
สร้างไฟล์ .env.local ที่ root ของโปรเจกต์ (ตัวอย่างค่าที่จำเป็น):

DATABASE_PATH=./mission-control.db
OPENCLAW_GATEWAY_URL=ws://127.0.0.1:18789
OPENCLAW_GATEWAY_TOKEN=8b338d04ab8d5385912ab91675973b07dd5e84830b76214d
MISSION_CONTROL_URL=http://localhost:3000

คำเตือน: อย่า commit ไฟล์นี้ไปยัง Git

4) สำรองฐานข้อมูลก่อนทำการเปลี่ยนแปลง
--------------------------------------
หากมีไฟล์ mission-control.db อยู่แล้ว ให้สำรองก่อนทุกครั้ง:

Copy-Item .\mission-control.db .\mission-control.db.backup -Force

5) รัน migrations และ seed (สร้าง DB ใหม่)
-----------------------------------------
เพื่อสร้าง schema และข้อมูลตัวอย่าง (เช่น agent "Charlie"):

npm run db:seed

- หาก seed แจ้งว่า "Charlie already exists" แปลว่ามีข้อมูลอยู่แล้ว หากต้องการเริ่มใหม่ให้สำรองแล้วลบ mission-control.db แล้วรัน seed อีกครั้ง

6) รันแอปในโหมดพัฒนา
-----------------------
ตรวจสอบไฟล์ package.json ว่ามีสคริปต์ใดให้ใช้ (เช่น dev หรือ start)

npm run dev
# หรือ
npm start

จากนั้นเปิดเบราเซอร์ที่:

http://localhost:3000

7) Watchdog: ตรวจหาและยุติการรันนานเกิน
------------------------------------------
มีสคริปต์ PowerShell สำหรับตรวจ session ที่รันนานและบันทึกผล:

C:\Users\PETESRW\clawd\scripts\abort-long-runs.ps1

รันแบบแมนนวล:

powershell -NoProfile -ExecutionPolicy Bypass -File "C:\Users\PETESRW\clawd\scripts\abort-long-runs.ps1"

สคริปต์จะเขียน log ที่:

C:\Users\PETESRW\clawd\logs\abort-long-runs.log

แนะนำให้ตั้งเป็น Scheduled Task (Windows Task Scheduler) เพื่อรันเป็นระยะ เช่น ทุก 5–15 นาที เพื่อไม่ต้องอนุมัติแบบ manual บ่อย ๆ

8) Pipeline เดโม (ไฟล์ที่เพิ่มโดย Assistant)
------------------------------------------
ไฟล์สำคัญที่เพิ่มเข้ามา:
- scripts/openclaw-dispatch.js — helper เรียก OpenClaw gateway ผ่าน WebSocket
- scripts/verify-task.js — ตรวจ build/test/http ของงาน
- scripts/create-and-run-task.js — สร้าง task ใน DB, assign, dispatch ไปยัง OpenClaw (payload ตัวอย่าง), run verification
- scripts/run-demo-with-env.js — อ่าน .env.local และรันเดโม
- scripts/_remote_run_demo.ps1 — PowerShell helper สำหรับรันเดโมจากระยะไกล
- scripts/add-company-agents.js — สคริปต์เพิ่ม agents ของบริษัท (CEO → Designer)

รันเดโมแบบอ่าน .env.local:

node .\scripts\run-demo-with-env.js

หรือรันโดยตั้ง env ใน session แล้วเรียกสคริปต์:

$env:OPENCLAW_GATEWAY_URL = 'ws://127.0.0.1:18789'
$env:OPENCLAW_GATEWAY_TOKEN = '<token>'
node .\scripts\create-and-run-task.js "Demo title" "Description"

ผลที่คาดจากเดโม:
- สร้าง task ในตาราง tasks และ events ใน DB
- พยายามเชื่อมต่อ/dispatch ไปยัง OpenClaw (payload ตัวอย่าง)
- รันการตรวจสอบ (build/test/http) และอัพเดตสถานะ task

9) การดีบักปัญหาทั่วไป
-------------------------
- ข้อผิดพลาด Sqlite (duplicate column): ปรับไฟล์ src/lib/db/schema.ts หรือสำรอง DB แล้ว wipe+seed ใหม่
- OPENCLAW env ไม่ถูกตั้ง: สคริปต์ dispatch จะโยน error — ตรวจ .env.local หรือตั้ง env ก่อนรัน
- Next.js build: verify-task อาจตีความเอาต์พุตเป็น error ถึงแม้ "Compiled successfully" — ปรับ verify-task.js ให้ยอมรับกรณีที่ compile ผ่าน
- ขาด dependency (เช่น ws): ติดตั้งผ่าน npm install

10) บริการภายนอก (Convex, Deploy)
----------------------------------
โปรเจกต์อาจมีค่า Convex ใน .env.local (NEXT_PUBLIC_CONVEX_URL, CONVEX_DEPLOYMENT) — ถาคุณไม่ได้ใช้ Convex ให้ลบ/ปิดการตั้งค่านี้หรืออย่าเรียกใช้งานโค้ดที่พยายามเชื่อม Convex

หากต้องการ deploy จริง (production) ให้ตั้งค่า secrets/credentials อย่างปลอดภัย และอย่าทำ deploy อัตโนมัติจาก agent โดยไม่มี human approval

11) ตั้ง Scheduled Task สำหรับ watchdog (ตัวอย่าง)
--------------------------------------------------
ตัวอย่างสั้น ๆ การสร้าง Windows Scheduled Task (PowerShell ต้องรันด้วยสิทธิ์ที่เหมาะสม):

$action = New-ScheduledTaskAction -Execute 'PowerShell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -File 'C:\Users\PETESRW\clawd\scripts\abort-long-runs.ps1'"
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration ([TimeSpan]::MaxValue)
Register-ScheduledTask -TaskName 'MissionControl-Watchdog' -Action $action -Trigger $trigger -Description 'Run abort-long-runs.ps1 every 5 minutes' -User $env:USERNAME

12) การขอความช่วยเหลือเพิ่มเติม
---------------------------------
ถ้าต้องการผมช่วยเพิ่ม:
- ปรับ verify-task.js: skip tests if no script, tolerate Next compile success
- Wire OpenClaw sessions_spawn ตาม protocol ของ gateway
- สร้าง webhook หรือ mobile trigger เพื่อรันเดโม/ watchdog โดยไม่ต้องอนุมัติ
- ขยาย README เป็นภาษาอังกฤษคู่กับไทย

ตอบกลับ (สั้น ๆ) ว่าต้องการให้ผมทำต่ออะไร: "Skip tests" / "Tolerate build" / "Wire gateway" / "Schedule watchdog" / "Extend README" / "Nothing".
