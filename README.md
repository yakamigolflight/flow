# BGEFlow

ระบบเบิกค่าใช้จ่าย สั่งซื้อวัสดุ และตัดงานผู้รับเหมา พร้อมขั้นตอนอนุมัติ สำหรับงานติดตั้งโซล่าเซลล์

> repo นี้เป็น public ห้าม commit รหัสผ่านหรือไฟล์ `.env*`

## เทคโนโลยี

| ส่วน | ใช้ |
|---|---|
| เว็บและ API | Next.js 16 (App Router), Tailwind CSS 4, ส่วนประกอบแบบ shadcn/ui, Motion บน Vercel (สิงคโปร์) |
| ฐานข้อมูล | Neon Postgres ผ่าน Drizzle ORM (ตาราง `records` เก็บ JSON แยกตาม `collection`) |
| รูปแนบ | Vercel Blob แบบ private เปิดได้ผ่าน `/api/files` หลังล็อกอินเท่านั้น |
| ล็อกอิน | Cookie session (JWT, `jose`) + bcrypt |

## ขั้นตอนอนุมัติ

| เอกสาร | ขั้นตอน |
|---|---|
| เบิกค่าใช้จ่าย (`EXP-001`) | ร่าง → PE → บัญชี → PM → จ่ายแล้ว |
| สั่งซื้อวัสดุ (`PO-001`) | ร่าง → PE → จัดซื้อ (ต้องใส่ร้านค้าและราคา) → PM → อนุมัติแล้ว |
| ตัดงาน ผรม. (`SUB-001`) | ร่าง → PE → บัญชี → PM → จ่ายแล้ว (หักประกันผลงาน 5% และเบิกล่วงหน้า) |

กฎที่เซิร์ฟเวอร์บังคับ:

- อนุมัติหรือตีกลับได้เฉพาะบทบาทที่ตรงกับขั้นตอนนั้น ผู้ดูแลระบบอนุมัติแทนไม่ได้
- ผู้สร้างแก้ไขได้เฉพาะตอนเป็นร่างหรือถูกตีกลับ แก้แล้วส่งอนุมัติใหม่ได้ โดยเริ่มจาก PE
- ผู้ขอเบิกเห็นเฉพาะเอกสารของตัวเอง บทบาทอื่นเห็นทั้งหมด
- ลบได้เฉพาะผู้สร้าง (ร่าง/ตีกลับ) หรือผู้ดูแลระบบ (ก่อนจบขั้นตอน)
- ยอดเงิน เลขที่เอกสาร และชื่อผู้สร้าง เซิร์ฟเวอร์เป็นคนกำหนด
- ถ้ามีคนแก้เอกสารไปก่อน ระบบจะไม่เขียนทับ และให้ตรวจสอบใหม่

## เริ่มพัฒนาบนเครื่อง

```bash
bun install
npx vercel link --project bgeflow
npx vercel env pull .env.local   # แล้วเพิ่ม AUTH_SECRET เอง (openssl rand -base64 32)
bun run dev                      # http://localhost:3000
```

`.env.local` ชี้ไปที่**ฐานข้อมูลจริง** ถ้าจะทดลองแก้ข้อมูล ให้สร้าง branch ใน Neon แล้วเปลี่ยน `DATABASE_URL`

ตรวจก่อน push: `bun run typecheck && bun run test && bun run build`

ฐานข้อมูลใหม่ (ต้องมี `DATABASE_URL` ใน environment):

```bash
bun run db:push   # สร้างตาราง
bun run db:seed   # สร้างผู้ใช้บทบาทละ 1 คน รหัสผ่านสุ่มอยู่ใน seed-users.local.txt
```

## Deploy

```bash
npx vercel deploy --prod
```

## โครงสร้างโค้ด

```
src/
  app/api/actions/   API หลัก: docs.list/save/approve/reject/delete, users.list/save, master.get/save
  app/api/auth/      login, logout, password
  app/api/upload/    ออก token ให้เบราว์เซอร์อัปโหลดรูปไป Blob
  app/api/files/     เปิดรูปแนบ (ตรวจสิทธิ์ก่อน)
  components/ui/     ปุ่ม การ์ด ป้าย ช่องกรอก ตาราง modal
  components/layout/ แถบบน เมนูล่าง เมนูเพิ่มเติม
  components/cards/  การ์ดเอกสาร การ์ดตัวเลข
  components/forms/  ฟอร์มเอกสาร ล็อกอิน
  components/views/  แดชบอร์ด รายการเอกสาร รออนุมัติ รายงาน ข้อมูลหลัก ผู้ใช้ ตั้งค่า
  hooks/             หน้าปัจจุบัน (เก็บใน URL)
  lib/flow.ts        ขั้นตอนอนุมัติ สิทธิ์ และสูตรยอดเงิน (ใช้ร่วมกันทั้งหน้าจอและ API)
  db/schema.ts       ตาราง records
  styles/            สีและ glass ตาม DESIGN.md
doc/original/        App.tsx ต้นแบบก่อนแปลง
DESIGN.md            แนวทางออกแบบ
```

เมนูในข้อ 6.1 ของ DESIGN.md ปรับให้ตรงกับงานนี้: ใช้ "ตัดงาน ผรม." แทน "Startup Check"
