import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ตารางเก็บข้อมูล Agent (พนักงาน)
  agents: defineTable({
    name: v.string(),
    role: v.string(),
    status: v.union(v.literal("idle"), v.literal("active"), v.literal("blocked")),
    currentTaskId: v.optional(v.id("tasks")),
    sessionKey: v.string(), // สำคัญ: ใช้เชื่อมกับ OpenClaw Session
  }),

  // ตารางเก็บงาน (Tasks)
  tasks: defineTable({
    title: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("inbox"),
      v.literal("assigned"),
      v.literal("in_progress"),
      v.literal("review"),
      v.literal("done")
    ),
    assigneeIds: v.array(v.id("agents")), // งานหนึ่งชิ้นอาจมีคนทำหลายคน
  }),

  // ตารางแชทคุยงาน (Messages)
  messages: defineTable({
    taskId: v.id("tasks"),
    fromAgentId: v.id("agents"),
    content: v.string(),
    attachments: v.optional(v.array(v.id("documents"))),
  }),

  // ตารางเก็บไฟล์งาน (Documents)
  documents: defineTable({
    title: v.string(),
    content: v.string(), // เก็บเนื้อหาแบบ Markdown
    type: v.string(), // เช่น "deliverable", "research"
    taskId: v.optional(v.id("tasks")),
  }),

  // ตาราง Log การทำงาน (Activity Feed)
  activities: defineTable({
    type: v.string(), // เช่น "task_created", "message_sent"
    agentId: v.id("agents"),
    message: v.string(),
  }),

  // ตารางแจ้งเตือน (Notifications)
  notifications: defineTable({
    mentionedAgentId: v.id("agents"),
    content: v.string(),
    delivered: v.boolean(),
  }),
});