
export type UserProfile = {
  id: string;
  name: string;
  username: string;
  username_lowercase?: string;
  profileImageUrl: string;
  email: string;
  bio?: string;
  fcmToken?: string;
  updatedAt?: any;
  youtubeUrl?: string;
  instagramUrl?: string;
  // Instagram Connection Fields
  instagramConnected?: boolean;
  instagramUsername?: string;
  instagramFollowers?: number;
  // YouTube Data API Fields
  youtubeConnected?: boolean;
  youtubeChannelId?: string;
  youtubeChannelTitle?: string;
  youtubeStats?: {
    subscriberCount: string;
    viewCount: string;
    videoCount: string;
  };
  // Monetization Fields
  totalEarnings?: number;
  pendingBalance?: number;
  adImpressions?: number;
  isMonetized?: boolean; // True only if accounts are linked
};
