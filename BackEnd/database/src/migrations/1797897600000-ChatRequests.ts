import type { MigrationInterface, QueryRunner } from "typeorm";

// Additive only: existing conversations keep working and need no request row.
export class ChatRequests1797897600000 implements MigrationInterface {
  name = "ChatRequests1797897600000";
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      CREATE TABLE chat_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "pairKey" varchar(73) NOT NULL UNIQUE,
        "senderId" uuid NOT NULL REFERENCES users(id),
        "receiverId" uuid NOT NULL REFERENCES users(id),
        status varchar(10) NOT NULL DEFAULT 'pending',
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "respondedAt" timestamptz,
        CONSTRAINT chat_requests_distinct_users CHECK ("senderId" <> "receiverId"),
        CONSTRAINT chat_requests_status_check CHECK (status IN ('pending', 'accepted', 'rejected'))
      );
      CREATE INDEX chat_requests_receiver_idx ON chat_requests ("receiverId", status);
      CREATE INDEX chat_requests_sender_idx ON chat_requests ("senderId", status);
    `);
  }
  async down(runner: QueryRunner): Promise<void> {
    await runner.query("DROP TABLE chat_requests;");
  }
}
