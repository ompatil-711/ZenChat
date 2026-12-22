import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Check } from "typeorm";
import type { Relation } from "typeorm";
import { User } from "./User.entity.js";

export type ChatRequestStatus = "pending" | "accepted" | "rejected";

@Entity("chat_requests")
@Check("chat_requests_distinct_users", `"senderId" <> "receiverId"`)
@Check("chat_requests_status_check", `status IN ('pending', 'accepted', 'rejected')`)
export class ChatRequest {
  @PrimaryGeneratedColumn("uuid") id!: string;
  // Same canonical key as Conversation.directKey: one request per pair, whichever side asks first.
  @Column({ type: "varchar", length: 73, unique: true }) pairKey!: string;
  @Column("uuid") senderId!: string;
  @Column("uuid") receiverId!: string;
  @Column({ type: "varchar", length: 10, default: "pending" }) status!: ChatRequestStatus;
  @CreateDateColumn({ type: "timestamptz" }) createdAt!: Date;
  @Column({ type: "timestamptz", nullable: true }) respondedAt!: Date | null;
  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "senderId" }) sender?: Relation<User>;
  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "receiverId" }) receiver?: Relation<User>;
}
