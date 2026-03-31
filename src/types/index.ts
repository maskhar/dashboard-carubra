export interface UserProfile {
  id: string;
  role: string;
  created_at: string;
}

export interface Group {
  id: string;
  group_id: string;
  group_name: string;
  route_type: string | null;
  invited_by_id: string | null;
  invited_by_name: string | null;
  invited_at: string | null;
  is_active: boolean;
}

export interface ChatLog {
  id: string;
  group_id: string;
  sender_id: string;
  sender_name: string;
  message_body: string;
  timestamp: string;
}
