import { AppDataSource, User, Conversation, ConversationMember, ChatRequest, HttpError, isUuid, directKey } from "@zenchat/database";
import type { ChatRequestStatus, PublicUser } from "@zenchat/database";
import TryCatch from "../config/TryCatch.js";
import { io } from "../config/socket.js";

function notify(request: ChatRequest, actor: PublicUser) {
  io.to(request.senderId).to(request.receiverId).emit("chatRequestUpdated", { status: request.status, actor });
}

export const sendChatRequest = TryCatch(async (req, res) => {
  const userId = req.user!._id;
  const otherUserId: unknown = typeof req.body?.otherUserId === "string" ? req.body.otherUserId.toLowerCase() : undefined;
  if (!isUuid(otherUserId) || otherUserId === userId) throw new HttpError(400, "Select another valid user.");
  const { request, created } = await AppDataSource.transaction(async manager => {
    const requests = manager.getRepository(ChatRequest);
    if (!await manager.getRepository(User).existsBy({ id: otherUserId })) throw new HttpError(404, "User not found.");
    const pairKey = directKey(userId, otherUserId);
    // Covers conversations that were opened before requests existed.
    if (await manager.getRepository(Conversation).existsBy({ directKey: pairKey })) throw new HttpError(409, "You are already connected.");
    const inserted = await requests.createQueryBuilder().insert()
      .values({ pairKey, senderId: userId, receiverId: otherUserId }).orIgnore().returning("id").execute();
    const request = await requests.findOneOrFail({ where: { pairKey }, lock: { mode: "pessimistic_write" } });
    if ((inserted.raw as unknown[]).length) return { request, created: true };
    if (request.status === "accepted") throw new HttpError(409, "You are already connected.");
    const sentByMe = request.senderId === userId;
    if (request.status === "pending") {
      if (!sentByMe) throw new HttpError(409, "This person already sent you a request. Accept it to start chatting.");
      return { request, created: false };
    }
    // A declined sender cannot ask again, but the person who declined may change their mind.
    if (sentByMe) throw new HttpError(403, "This person declined your request.");
    Object.assign(request, { senderId: userId, receiverId: otherUserId, status: "pending", createdAt: new Date(), respondedAt: null });
    return { request: await requests.save(request), created: true };
  });
  if (created) notify(request, req.user!);
  res.status(created ? 201 : 200).json({ message: "Request sent", requestId: request.id });
});

interface RequestRow {
  id: string; status: ChatRequestStatus; createdAt: Date; incoming: boolean; userId: string; name: string; email: string;
}
export const getChatRequests = TryCatch(async (req, res) => {
  // Requests I declined are left out; my own declined ones stay so the UI can explain why I cannot ask again.
  const rows = await AppDataSource.query<RequestRow[]>(`
    SELECT r.id, r.status, r."createdAt", r."receiverId" = $1 AS incoming, u.id AS "userId", u.name, u.email
    FROM chat_requests r
    JOIN users u ON u.id = CASE WHEN r."receiverId" = $1 THEN r."senderId" ELSE r."receiverId" END
    WHERE (r."receiverId" = $1 AND r.status = 'pending')
      OR (r."senderId" = $1 AND r.status IN ('pending', 'rejected'))
    ORDER BY r."createdAt" DESC, r.id DESC LIMIT 1000
  `, [req.user!._id]);
  res.json({ requests: rows.map(row => ({
    _id: row.id, status: row.status, direction: row.incoming ? "incoming" : "outgoing", createdAt: row.createdAt,
    user: { _id: row.userId, name: row.name, email: row.email },
  })) });
});

const respond = (status: "accepted" | "rejected") => TryCatch(async (req, res) => {
  const userId = req.user!._id;
  const id = req.params.requestId;
  if (!isUuid(id)) throw new HttpError(400, "Invalid request.");
  const { request, chatId } = await AppDataSource.transaction(async manager => {
    const requests = manager.getRepository(ChatRequest);
    // Only the receiver can answer; everyone else, including the sender, sees no request.
    const request = await requests.findOne({ where: { id, receiverId: userId }, lock: { mode: "pessimistic_write" } });
    if (!request) throw new HttpError(404, "Request not found.");
    if (request.status !== "pending") throw new HttpError(409, "This request was already answered.");
    request.status = status;
    request.respondedAt = new Date();
    await requests.save(request);
    if (status === "rejected") return { request, chatId: undefined };
    // The only place conversations are created: sending a message requires membership, so it requires acceptance.
    const conversations = manager.getRepository(Conversation);
    await conversations.createQueryBuilder().insert().values({ directKey: request.pairKey }).orIgnore().execute();
    const chat = await conversations.findOneByOrFail({ directKey: request.pairKey });
    await manager.getRepository(ConversationMember).createQueryBuilder().insert().values([
      { conversationId: chat.id, userId: request.senderId }, { conversationId: chat.id, userId: request.receiverId },
    ]).orIgnore().execute();
    return { request, chatId: chat.id };
  });
  notify(request, req.user!);
  if (chatId) io.to(request.senderId).to(request.receiverId).emit("chatCreated");
  res.json(chatId ? { message: "Request accepted", chatId } : { message: "Request declined" });
});
export const acceptChatRequest = respond("accepted");
export const declineChatRequest = respond("rejected");
