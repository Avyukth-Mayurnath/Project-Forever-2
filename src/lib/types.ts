export interface Family {
  id: string;
  name: string;
  slug: string;
  invite_code: string;
  created_at: string;
}

export interface Profile {
  id: string;
  family_id: string;
  display_name: string;
  username: string | null;
  role: 'member' | 'admin';
  avatar_url: string | null;
  created_at: string;
}

export interface Collection {
  id: string;
  family_id: string;
  slug: string;
  title: string;
  description: string | null;
  sort_order: number;
}

export type MemoryStatus = 'pending' | 'approved' | 'rejected';

export interface Memory {
  id: string;
  family_id: string;
  collection_id: string | null;
  submitted_by: string | null;
  title: string;
  description: string | null;
  location: string | null;
  memory_date: string | null;
  memory_year: number | null;
  import_key: string | null;
  people: string[];
  photo_url: string | null;
  photo_path: string | null;
  status: MemoryStatus;
  is_sample: boolean;
  created_at: string;
}

export interface Letter {
  id: string;
  family_id: string;
  author: 'amma' | 'appa' | 'family';
  title: string;
  salutation: string | null;
  body: string;
  dedication: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
}

export type AwardKind = 'award' | 'legend' | 'tradition' | 'story';

export interface Award {
  id: string;
  family_id: string;
  kind: AwardKind;
  title: string;
  recipient: string | null;
  year: number | null;
  description: string | null;
  photo_url: string | null;
  photo_path: string | null;
  is_sample: boolean;
  created_at: string;
}

export interface Goal {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  target_year: number;
  category: string | null;
  is_done: boolean;
  done_at: string | null;
  photo_url: string | null;
  photo_path: string | null;
  is_sample: boolean;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  family_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface ForumThread {
  id: string;
  family_id: string;
  author_id: string;
  title: string;
  body: string;
  is_announcement: boolean;
  created_at: string;
}

export interface ForumReply {
  id: string;
  thread_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export type ReactionTarget = 'memory' | 'thread' | 'reply';

export interface Reaction {
  id: string;
  family_id: string;
  author_id: string;
  target_type: ReactionTarget;
  target_id: string;
  kind: 'heart' | 'star' | 'smile';
  created_at: string;
}

export interface Poll {
  id: string;
  family_id: string;
  question: string;
  created_by: string | null;
  closes_at: string | null;
  is_open: boolean;
  created_at: string;
}

export interface PollOption {
  id: string;
  poll_id: string;
  label: string;
  sort_order: number;
}

export interface PollVote {
  id: string;
  family_id: string;
  poll_id: string;
  option_id: string;
  voter_id: string;
  created_at: string;
}

export interface Challenge {
  id: string;
  family_id: string;
  title: string;
  description: string | null;
  month_label: string | null;
  status: 'active' | 'past';
  created_at: string;
}

export interface WallNote {
  id: string;
  family_id: string;
  author_id: string;
  body: string;
  color: string;
  created_at: string;
}

export type Page =
  | 'entrance'
  | 'museum'
  | 'tributes'
  | 'fame'
  | 'future'
  | 'lounge'
  | 'forever'
  | 'auth'
  | 'admin';
