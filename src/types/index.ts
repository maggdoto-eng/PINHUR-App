export type UserRole = 'admin' | 'organizer' | 'participant';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  district: string;
  points: number;
  badges: Badge[];
  joinedAt: Date;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  type: 'highlight' | 'video' | 'story' | 'announcement' | 'challenge' | 'resource';
  mediaUrl?: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  tags: string[];
  createdAt: Date;
  likes: number;
  isBookmarked?: boolean;
}

export interface Session {
  id: string;
  title: string;
  description: string;
  speakerName: string;
  speakerBio?: string;
  speakerAvatar?: string;
  dateTime: Date;
  duration: number;
  status: 'upcoming' | 'live' | 'past';
  joinLink?: string;
  recordingUrl?: string;
  programId?: string;
  tags: string[];
}

export interface Opportunity {
  id: string;
  title: string;
  category: 'course' | 'scholarship' | 'job' | 'volunteer' | 'grant';
  organization: string;
  location: string;
  description: string;
  eligibility?: string;
  deadline?: Date;
  applyLink: string;
  isFeatured?: boolean;
}

export interface Project {
  id: string;
  title: string;
  category: 'education' | 'health' | 'environment' | 'culture' | 'technology';
  description: string;
  problem: string;
  solution: string;
  district: string;
  status: 'idea' | 'in_progress' | 'completed';
  teamMembers: string[];
  creatorId: string;
  creatorName: string;
  updates: ProjectUpdate[];
  createdAt: Date;
}

export interface ProjectUpdate {
  id: string;
  text: string;
  mediaUrl?: string;
  createdAt: Date;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  instructions: string;
  category: 'kindness' | 'leadership' | 'community' | 'culture' | 'environment';
  points: number;
  badgeId?: string;
  deadline: Date;
  proofRequired: string;
  participantsCount: number;
  isActive: boolean;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  earnedAt?: Date;
}

export interface Survey {
  id: string;
  title: string;
  description: string;
  questions: SurveyQuestion[];
  isActive: boolean;
  createdAt: Date;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  type: 'multiple_choice' | 'scale' | 'short_answer';
  options?: string[];
}
