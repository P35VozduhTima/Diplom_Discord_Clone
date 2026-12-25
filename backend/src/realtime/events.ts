export const ClientEvent = {
  ChannelJoin: 'channel:join',
  ChannelLeave: 'channel:leave',
  MessageSend: 'message:send',
  MessageEdit: 'message:edit',
  MessageDelete: 'message:delete',
} as const;

export const ServerEvent = {
  Ready: 'system:ready',
  Error: 'system:error',
  MessageNew: 'message:new',
  MessageAck: 'message:ack',
  MessageUpdated: 'message:updated',
  MessageDeleted: 'message:deleted',
  ChannelCreated: 'channel:created',
  ChannelDeleted: 'channel:deleted',
  MemberJoined: 'member:joined',
  MemberRemoved: 'member:removed',
} as const;

export type ClientEventName = (typeof ClientEvent)[keyof typeof ClientEvent];
export type ServerEventName = (typeof ServerEvent)[keyof typeof ServerEvent];

export interface MessagePayload {
  id: string;
  channelId: string;
  authorId: string;
  content: string;
  createdAt: string;
  editedAt: string | null;
}

export interface MessageSendPayload {
  channelId: string;
  content: string;
  tempId: string;
}

export interface MessageAckPayload {
  tempId: string;
  message: MessagePayload;
}

export interface MessageEditPayload {
  messageId: string;
  content: string;
}

export interface MessageDeletePayload {
  messageId: string;
}

export interface ReadyPayload {
  socketId: string;
}

export interface ErrorPayload {
  code: string;
  message: string;
}
