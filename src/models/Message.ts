import { Collection, Db } from "mongodb";

export interface ChatMessage {
  _id?: string;
  chatId: number;
  userId: number;
  username?: string;
  text: string;
  date: Date;
}

export function getMessageCollection(db: Db): Collection<ChatMessage> {
  return db.collection<ChatMessage>("messages");
}
